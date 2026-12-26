package com.kingofcards.koc_leads_backend.lead;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import javax.xml.stream.XMLInputFactory;
import javax.xml.stream.XMLStreamConstants;
import javax.xml.stream.XMLStreamException;
import javax.xml.stream.XMLStreamReader;

/** Reads the first sheet of an .xlsx file, or a .csv file, as plain text. */
final class TableReader {

    private static final int MAX_UNZIPPED = 60_000_000;

    /** One row, with the row number that the user sees in Excel. */
    record Line(int number, List<String> cells) {
        String cell(int column) {
            return column < cells.size() ? cells.get(column).trim() : "";
        }

        boolean isEmpty() {
            return cells.stream().allMatch(String::isBlank);
        }
    }

    private TableReader() {
    }

    static List<Line> read(String fileName, byte[] file) throws IOException {
        String name = fileName == null ? "" : fileName.toLowerCase();
        List<Line> lines;
        if (name.endsWith(".xlsx")) {
            try {
                lines = readExcel(file);
            } catch (XMLStreamException | RuntimeException broken) {
                throw new IOException("This Excel file could not be read", broken);
            }
        } else if (name.endsWith(".csv")) {
            lines = readCsv(decode(file));
        } else {
            throw new IOException("Choose an .xlsx or .csv file");
        }
        return lines.stream().filter(line -> !line.isEmpty()).toList();
    }

    // ---------- Excel ----------

    private static List<Line> readExcel(byte[] file) throws IOException, XMLStreamException {
        Map<String, byte[]> parts = new HashMap<>();
        long size = 0;
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(file))) {
            for (ZipEntry entry = zip.getNextEntry(); entry != null; entry = zip.getNextEntry()) {
                if (entry.getName().startsWith("xl/") && !entry.getName().startsWith("xl/media/")) {
                    byte[] content = zip.readNBytes(MAX_UNZIPPED);
                    size += content.length;
                    if (size >= MAX_UNZIPPED) {
                        throw new IOException("This Excel file is too large");
                    }
                    parts.put(entry.getName(), content);
                }
            }
        }
        byte[] sheet = parts.get(firstSheet(parts));
        if (sheet == null) {
            throw new IOException("This Excel file could not be read");
        }
        return readSheet(sheet, readSharedTexts(parts.get("xl/sharedStrings.xml")));
    }

    private static String firstSheet(Map<String, byte[]> parts) throws XMLStreamException {
        String id = null;
        XMLStreamReader book = open(parts.get("xl/workbook.xml"));
        while (id == null && book.hasNext()) {
            if (book.next() == XMLStreamConstants.START_ELEMENT && book.getLocalName().equals("sheet")) {
                for (int i = 0; i < book.getAttributeCount(); i++) {
                    // The attribute is r:id. Its namespace differs between Excel versions
                    if (book.getAttributeLocalName(i).equals("id")) {
                        id = book.getAttributeValue(i);
                    }
                }
            }
        }
        XMLStreamReader links = open(parts.get("xl/_rels/workbook.xml.rels"));
        while (links.hasNext()) {
            if (links.next() == XMLStreamConstants.START_ELEMENT && links.getLocalName().equals("Relationship")
                    && links.getAttributeValue(null, "Id").equals(id)) {
                String target = links.getAttributeValue(null, "Target");
                return target.startsWith("/") ? target.substring(1) : "xl/" + target;
            }
        }
        return "xl/worksheets/sheet1.xml";
    }

    /** Excel keeps repeated text in one list, and the cells point to it by number. */
    private static List<String> readSharedTexts(byte[] xml) throws XMLStreamException {
        List<String> texts = new ArrayList<>();
        if (xml == null) {
            return texts;
        }
        XMLStreamReader reader = open(xml);
        StringBuilder text = new StringBuilder();
        while (reader.hasNext()) {
            int event = reader.next();
            if (event == XMLStreamConstants.START_ELEMENT && reader.getLocalName().equals("t")) {
                text.append(reader.getElementText());
            } else if (event == XMLStreamConstants.END_ELEMENT && reader.getLocalName().equals("si")) {
                texts.add(text.toString());
                text.setLength(0);
            }
        }
        return texts;
    }

    private static List<Line> readSheet(byte[] xml, List<String> sharedTexts) throws XMLStreamException {
        List<Line> lines = new ArrayList<>();
        List<String> cells = new ArrayList<>();
        int rowNumber = 0;
        String type = null;
        StringBuilder value = new StringBuilder();
        XMLStreamReader reader = open(xml);
        while (reader.hasNext()) {
            int event = reader.next();
            if (event == XMLStreamConstants.START_ELEMENT) {
                switch (reader.getLocalName()) {
                    case "row" -> {
                        String number = reader.getAttributeValue(null, "r");
                        rowNumber = number == null ? rowNumber + 1 : Integer.parseInt(number);
                        cells = new ArrayList<>();
                    }
                    case "c" -> {
                        type = reader.getAttributeValue(null, "t");
                        value.setLength(0);
                        String place = reader.getAttributeValue(null, "r");
                        // Excel leaves out empty cells, so fill the gap
                        while (place != null && cells.size() < columnOf(place)) {
                            cells.add("");
                        }
                    }
                    case "v", "t" -> value.append(reader.getElementText());
                    default -> { }
                }
            } else if (event == XMLStreamConstants.END_ELEMENT) {
                if (reader.getLocalName().equals("c")) {
                    cells.add(cellText(type, value.toString(), sharedTexts));
                } else if (reader.getLocalName().equals("row")) {
                    lines.add(new Line(rowNumber, cells));
                }
            }
        }
        return lines;
    }

    private static String cellText(String type, String value, List<String> sharedTexts) {
        if (value.isEmpty() || "e".equals(type)) {
            return "";
        }
        if ("s".equals(type)) {
            return sharedTexts.get(Integer.parseInt(value));
        }
        if ("b".equals(type)) {
            return value.equals("1") ? "TRUE" : "FALSE";
        }
        if (type == null || type.equals("n")) {
            // Without this, a phone number could become 9.87654321E9
            return BigDecimal.valueOf(Double.parseDouble(value)).stripTrailingZeros().toPlainString();
        }
        return value;
    }

    /** C5 is column 2, because A is column 0. */
    private static int columnOf(String place) {
        int column = 0;
        for (char letter : place.toCharArray()) {
            if (letter < 'A' || letter > 'Z') {
                break;
            }
            column = column * 26 + letter - 'A' + 1;
        }
        return Math.min(column - 1, 16_384);
    }

    private static XMLStreamReader open(byte[] xml) throws XMLStreamException {
        XMLInputFactory factory = XMLInputFactory.newInstance();
        // An uploaded file must not be able to load other files
        factory.setProperty(XMLInputFactory.SUPPORT_DTD, false);
        factory.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, false);
        return factory.createXMLStreamReader(new ByteArrayInputStream(xml));
    }

    // ---------- CSV ----------

    private static String decode(byte[] file) {
        String text;
        try {
            text = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(file)).toString();
        } catch (CharacterCodingException notUtf8) {
            text = new String(file, Charset.forName("windows-1252")); // the older CSV type in Excel
        }
        return text.startsWith("\uFEFF") ? text.substring(1) : text;
    }

    private static List<Line> readCsv(String text) {
        List<Line> lines = new ArrayList<>();
        List<String> cells = new ArrayList<>();
        StringBuilder cell = new StringBuilder();
        boolean quoted = false;
        for (int i = 0; i < text.length(); i++) {
            char letter = text.charAt(i);
            if (quoted) {
                if (letter != '"') {
                    cell.append(letter);
                } else if (i + 1 < text.length() && text.charAt(i + 1) == '"') {
                    cell.append('"');
                    i++;
                } else {
                    quoted = false;
                }
            } else if (letter == '"') {
                quoted = true;
            } else if (letter == ',') {
                cells.add(cell.toString());
                cell.setLength(0);
            } else if (letter == '\n') {
                cells.add(cell.toString());
                cell.setLength(0);
                lines.add(new Line(lines.size() + 1, cells));
                cells = new ArrayList<>();
            } else if (letter != '\r') {
                cell.append(letter);
            }
        }
        cells.add(cell.toString());
        lines.add(new Line(lines.size() + 1, cells));
        return lines;
    }
}