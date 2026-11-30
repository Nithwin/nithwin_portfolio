import React, { useState } from "react";
import { FaPaperPlane, FaCheck } from "react-icons/fa";

const RECIPIENT_EMAIL = "vmnithwin@gmail.com";

function buildEmailLinks({ name, email, message }) {
  const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
  const body = encodeURIComponent(
    `Hi Nithwin,\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}\n`
  );
  return {
    gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${RECIPIENT_EMAIL}&su=${subject}&body=${body}`,
    mailtoUrl: `mailto:${RECIPIENT_EMAIL}?subject=${subject}&body=${body}`,
  };
}

export default function ContactForm() {
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [contactStatus, setContactStatus] = useState("idle");
  const [lastLinks, setLastLinks] = useState(null);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const links = buildEmailLinks(contactForm);
    setLastLinks(links);

    // Open Gmail compose synchronously on user submit so popup blockers allow it
    const opened = window.open(links.gmailUrl, "_blank", "noopener,noreferrer");
    if (!opened) {
      window.location.href = links.mailtoUrl;
    }

    setContactStatus("success");
    setContactForm({
      name: "",
      email: "",
      message: "",
    });
    setTimeout(() => setContactStatus("idle"), 8000);
  };

  return (
    <form
      className="contact-form-card reveal-item"
      onSubmit={handleContactSubmit}
    >
      <div className="contact-form-row">
        <div className="contact-form-field">
          <label className="contact-form-label" htmlFor="contact-name">YOUR NAME *</label>
          <input
            id="contact-name"
            name="name"
            autoComplete="name"
            type="text"
            required
            className="contact-input contact-form-input"
            placeholder="John Doe"
            value={contactForm.name}
            onChange={(e) =>
              setContactForm({ ...contactForm, name: e.target.value })
            }
          />
        </div>
        <div className="contact-form-field">
          <label className="contact-form-label" htmlFor="contact-email">YOUR EMAIL *</label>
          <input
            id="contact-email"
            name="email"
            autoComplete="email"
            type="email"
            required
            className="contact-input contact-form-input"
            placeholder="john@example.com"
            value={contactForm.email}
            onChange={(e) =>
              setContactForm({ ...contactForm, email: e.target.value })
            }
          />
        </div>
      </div>

      <div className="contact-form-field">
        <label className="contact-form-label" htmlFor="contact-message">YOUR MESSAGE *</label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          className="contact-textarea contact-form-textarea"
          placeholder="Tell me about your project, team, or opportunity..."
          value={contactForm.message}
          onChange={(e) =>
            setContactForm({ ...contactForm, message: e.target.value })
          }
        />
      </div>

      <div className="contact-form-actions">
        <button
          type="submit"
          className="contact-submit-btn btn-primary"
          disabled={contactStatus === "sending"}
          data-cursor="SEND"
        >
          {contactStatus === "sending" ? (
            <span>TRANSMITTING MESSAGE...</span>
          ) : contactStatus === "success" ? (
            <>
              <FaCheck />
              <span>MESSAGE SENT SUCCESSFULLY</span>
            </>
          ) : (
            <>
              <FaPaperPlane />
              <span>TRANSMIT DISPATCH ↗</span>
            </>
          )}
        </button>
      </div>

      {contactStatus === "success" && (
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "12px",
            color: "var(--accent)",
            marginTop: "12px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            alignItems: "center",
          }}
        >
          <span>✓ Opening Gmail compose with your message ready to send.</span>
          {lastLinks && (
            <span style={{ color: "var(--fg-muted)", fontSize: "11px" }}>
              Didn&apos;t open?{" "}
              <a
                href={lastLinks.gmailUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--accent)", textDecoration: "underline" }}
              >
                Open Gmail ↗
              </a>{" "}
              or{" "}
              <a
                href={lastLinks.mailtoUrl}
                style={{ color: "var(--accent)", textDecoration: "underline" }}
              >
                Default Mail App ↗
              </a>
            </span>
          )}
        </div>
      )}
    </form>
  );
}
