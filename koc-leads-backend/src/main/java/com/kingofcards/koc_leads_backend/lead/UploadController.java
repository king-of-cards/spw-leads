package com.kingofcards.koc_leads_backend.lead;

import com.kingofcards.koc_leads_backend.auth.AllowedRoles;
import com.kingofcards.koc_leads_backend.auth.LoginCheck;
import com.kingofcards.koc_leads_backend.auth.UserInfo;
import com.kingofcards.koc_leads_backend.lead.UploadData.PastUpload;
import com.kingofcards.koc_leads_backend.lead.UploadData.UploadResult;
import java.io.IOException;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Bulk upload is only for the admin. Everyone else gets "You do not have access to this". */
@RestController
@RequestMapping("/api/uploads")
@AllowedRoles("admin")
public class UploadController {

    private final UploadService uploads;

    public UploadController(UploadService uploads) {
        this.uploads = uploads;
    }

    /** Checks the file and saves nothing. */
    @PostMapping("/preview")
    public UploadResult preview(@RequestAttribute(LoginCheck.USER) UserInfo user,
                                @RequestParam(name = "type") String type, @RequestParam(name = "file") MultipartFile file)
            throws IOException {
        return uploads.run(user, type, file.getOriginalFilename(), file.getBytes(), false);
    }

    /** Checks the same file again and saves the good rows. */
    @PostMapping("/confirm")
    public UploadResult confirm(@RequestAttribute(LoginCheck.USER) UserInfo user,
                                @RequestParam(name = "type") String type, @RequestParam(name = "file") MultipartFile file)
            throws IOException {
        return uploads.run(user, type, file.getOriginalFilename(), file.getBytes(), true);
    }

    @GetMapping("/template")
    public ResponseEntity<byte[]> template(@RequestAttribute(LoginCheck.USER) UserInfo user,
                                           @RequestParam(name = "type") String type) throws IOException {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + uploads.checkType(user, type)
                        + "-template.xlsx\"")
                .body(uploads.template(user, type));
    }

    @GetMapping
    public List<PastUpload> past(@RequestAttribute(LoginCheck.USER) UserInfo user) {
        return uploads.past(user);
    }
}