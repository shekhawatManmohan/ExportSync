/* ==========================================================================
   Gmail Outreach Composer, PDF Attachment & Anti-Spam Guardrails
   ========================================================================== */
window.ExportDash = window.ExportDash || {};

window.ExportDash.Outreach = (function () {
  function interpolateTemplate(template, lead, senderName, senderCompany) {
    if (!lead) return template;
    return template
      .replace(/\{\{buyerName\}\}/g, lead.buyerName || "Purchasing Team")
      .replace(/\{\{company\}\}/g, lead.company || "your showroom")
      .replace(/\{\{product\}\}/g, lead.product || "Home Decor")
      .replace(/\{\{city\}\}/g, lead.city || "your area")
      .replace(/\{\{senderName\}\}/g, senderName || "Export Manager")
      .replace(/\{\{senderCompany\}\}/g, senderCompany || "India Craft Exports");
  }

  function evaluateGuardrails(recipients, attachmentName, dupIds) {
    const hasRecipients = recipients.length > 0;
    const allValidEmails = hasRecipients && recipients.every((r) => r.emailStatus === "Valid");
    const allB2B = hasRecipients && recipients.every((r) => r.buyerType === "B2B Business");
    const noDuplicates = hasRecipients && recipients.every((r) => !dupIds.has(r.id) && r.outreachStatus !== "Sent");
    const hasPdf = Boolean(attachmentName && attachmentName.toLowerCase().endsWith(".pdf"));
    const underRateLimit = recipients.length <= 25;

    const checks = [
      { label: "All recipients have validated emails", passed: allValidEmails },
      { label: "B2B Business buyers only (No individual consumers)", passed: allB2B },
      { label: "Duplicate-send protection (Uncontacted unique leads)", passed: noDuplicates },
      { label: "Product Presentation PDF attached", passed: hasPdf },
      { label: "Safe batch volume (<= 25 emails/batch to avoid spam)", passed: underRateLimit && hasRecipients }
    ];

    const canSend = checks.every((c) => c.passed);
    return { checks, canSend };
  }

  return {
    interpolateTemplate,
    evaluateGuardrails
  };
})();
