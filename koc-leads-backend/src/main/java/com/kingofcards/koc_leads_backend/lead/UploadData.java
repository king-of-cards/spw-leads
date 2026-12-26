package com.kingofcards.koc_leads_backend.lead;

import java.time.Instant;
import java.util.List;

/** The JSON that the bulk upload APIs send. */
public final class UploadData {

    private UploadData() {
    }

    /** One row that cannot be saved. The row number is the one shown in Excel. */
    public record RowError(int rowNumber, String reason) {
    }

    /** The answer to preview and confirm. savedRows is 0 for a preview. */
    public record UploadResult(Long batchId, String fileName, String uploadType, int totalRows, int goodRows,
                               int savedRows, List<RowError> errors, List<String> ignoredColumns) {
    }

    /** One line in the list of past uploads. */
    public record PastUpload(long id, String fileName, String uploadType, int totalRows, int savedRows,
                             int errorRows, String uploadedBy, Instant createdAt) {
    }
}