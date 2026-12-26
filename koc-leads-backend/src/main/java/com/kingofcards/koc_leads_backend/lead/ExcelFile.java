package com.kingofcards.koc_leads_backend.lead;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/** Makes a simple Excel (.xlsx) file, which is a zip with a few XML files inside. */
final class ExcelFile {

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final LocalDateTime EXCEL_START = LocalDateTime.of(1899, 12, 30, 0, 0);
    private static final String XML = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>";
    private static final String MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    private static final String LINKS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    private static final String PACKAGE = "http://schemas.openxmlformats.org/package/2006/";
    private static final String TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.";

    // Styles, in the same order as cellXfs below
    private static final int BOLD = 1;
    private static final int DAY = 2;
    private static final int DAY_AND_TIME = 3;

    private ExcelFile() {
    }

    static byte[] make(String sheetName, List<String> headers, List<List<Object>> rows) throws IOException {
        ByteArrayOutputStream file = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(file)) {
            add(zip, "[Content_Types].xml", XML + "<Types xmlns=\"" + PACKAGE + "content-types\">"
                    + "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>"
                    + "<Override PartName=\"/xl/workbook.xml\" ContentType=\"" + TYPE + "sheet.main+xml\"/>"
                    + "<Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"" + TYPE + "worksheet+xml\"/>"
                    + "<Override PartName=\"/xl/styles.xml\" ContentType=\"" + TYPE + "styles+xml\"/></Types>");
            add(zip, "_rels/.rels", XML + "<Relationships xmlns=\"" + PACKAGE + "relationships\">"
                    + "<Relationship Id=\"rId1\" Type=\"" + LINKS + "/officeDocument\" Target=\"xl/workbook.xml\"/>"
                    + "</Relationships>");
            add(zip, "xl/workbook.xml", XML + "<workbook xmlns=\"" + MAIN + "\" xmlns:r=\"" + LINKS + "\"><sheets>"
                    + "<sheet name=\"" + escape(sheetName) + "\" sheetId=\"1\" r:id=\"rId1\"/></sheets></workbook>");
            add(zip, "xl/_rels/workbook.xml.rels", XML + "<Relationships xmlns=\"" + PACKAGE + "relationships\">"
                    + "<Relationship Id=\"rId1\" Type=\"" + LINKS + "/worksheet\" Target=\"worksheets/sheet1.xml\"/>"
                    + "<Relationship Id=\"rId2\" Type=\"" + LINKS + "/styles\" Target=\"styles.xml\"/></Relationships>");
            add(zip, "xl/styles.xml", XML + "<styleSheet xmlns=\"" + MAIN + "\"><numFmts count=\"2\">"
                    + "<numFmt numFmtId=\"164\" formatCode=\"dd\\-mmm\\-yyyy\"/>"
                    + "<numFmt numFmtId=\"165\" formatCode=\"dd\\-mmm\\-yyyy\\ hh:mm\\ AM/PM\"/></numFmts>"
                    + "<fonts count=\"2\"><font><sz val=\"11\"/><name val=\"Calibri\"/></font>"
                    + "<font><b/><sz val=\"11\"/><name val=\"Calibri\"/></font></fonts>"
                    + "<fills count=\"2\"><fill><patternFill patternType=\"none\"/></fill>"
                    + "<fill><patternFill patternType=\"gray125\"/></fill></fills>"
                    + "<borders count=\"1\"><border><left/><right/><top/><bottom/><diagonal/></border></borders>"
                    + "<cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs>"
                    + "<cellXfs count=\"4\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/>"
                    + "<xf numFmtId=\"0\" fontId=\"1\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyFont=\"1\"/>"
                    + "<xf numFmtId=\"164\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\"/>"
                    + "<xf numFmtId=\"165\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\"/>"
                    + "</cellXfs></styleSheet>");
            add(zip, "xl/worksheets/sheet1.xml", sheet(headers, rows));
        }
        return file.toByteArray();
    }

    private static String sheet(List<String> headers, List<List<Object>> rows) {
        StringBuilder xml = new StringBuilder(XML).append("<worksheet xmlns=\"").append(MAIN).append("\">")
                .append("<sheetViews><sheetView workbookViewId=\"0\">")
                .append("<pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/>")
                .append("</sheetView></sheetViews><cols><col min=\"1\" max=\"").append(headers.size())
                .append("\" width=\"22\" customWidth=\"1\"/></cols><sheetData><row>");
        headers.forEach(header -> textCell(xml, header, BOLD));
        xml.append("</row>");
        for (List<Object> row : rows) {
            xml.append("<row>");
            row.forEach(value -> cell(xml, value));
            xml.append("</row>");
        }
        return xml.append("</sheetData></worksheet>").toString();
    }

    private static void cell(StringBuilder xml, Object value) {
        if (value == null) {
            xml.append("<c/>");
        } else if (value instanceof Instant time) {
            numberCell(xml, excelDay(LocalDateTime.ofInstant(time, INDIA)), DAY_AND_TIME);
        } else if (value instanceof LocalDate date) {
            numberCell(xml, excelDay(date.atStartOfDay()), DAY);
        } else if (value instanceof Number number) {
            numberCell(xml, number, 0);
        } else {
            // Text stays text, so phone numbers are whole and nothing can run as a formula
            textCell(xml, value.toString(), 0);
        }
    }

    private static void numberCell(StringBuilder xml, Number number, int style) {
        xml.append("<c s=\"").append(style).append("\"><v>").append(number).append("</v></c>");
    }

    private static void textCell(StringBuilder xml, String text, int style) {
        xml.append("<c t=\"inlineStr\" s=\"").append(style).append("\"><is><t xml:space=\"preserve\">")
                .append(escape(text)).append("</t></is></c>");
    }

    /** Excel saves a date as the number of days since 30 December 1899. */
    private static double excelDay(LocalDateTime time) {
        return ChronoUnit.SECONDS.between(EXCEL_START, time) / 86_400.0;
    }

    private static String escape(String text) {
        return text.replaceAll("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\uFFFE\\uFFFF]", "")
                .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }

    private static void add(ZipOutputStream zip, String name, String content) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(content.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }
}