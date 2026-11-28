import { db } from "/js/firebase-config.js";
import {
    collection,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

// এখনে web3forms.com থেকে পাওয়া তোমার Access Key বসাও
const WEB3FORMS_ACCESS_KEY = "612d900e-37f5-466d-a2a1-a5cc734dcf6b";

function findContactForm() {
    const contactSection =
        document.getElementById("contact") ||
        Array.from(document.querySelectorAll("h1, h2, h3"))
            .find((h) => /contact\s*me/i.test((h.textContent || "").trim()))
            ?.closest("section, div");

    if (contactSection) {
        const form = contactSection.querySelector("form");
        if (form) return form;
    }
    return document.querySelector("form");
}

function getFormValues(form) {
    const textInputs = Array.from(
        form.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"])')
    );
    const textarea = form.querySelector("textarea");

    const emailEl =
        form.querySelector('input[type="email"]') ||
        textInputs.find((i) => /email/i.test(i.name + " " + i.id + " " + i.placeholder));

    const nameEl =
        textInputs.find((i) => i !== emailEl && /name/i.test(i.name + " " + i.id + " " + i.placeholder)) ||
        textInputs.find((i) => i !== emailEl);

    const subjectEl =
        textInputs.find((i) => i !== emailEl && i !== nameEl && /subject/i.test(i.name + " " + i.id + " " + i.placeholder)) ||
        textInputs.find((i) => i !== emailEl && i !== nameEl);

    return {
        name: (nameEl?.value || "").trim(),
        email: (emailEl?.value || "").trim(),
        subject: (subjectEl?.value || "").trim(),
        message: (textarea?.value || "").trim()
    };
}

function showStatus(form, message, isError = false) {
    let box = form.querySelector(".contact-status-box");
    if (!box) {
        box = document.createElement("div");
        box.className = "contact-status-box";
        box.style.marginTop = "14px";
        box.style.padding = "12px 15px";
        box.style.borderRadius = "8px";
        box.style.fontSize = "0.92rem";
        box.style.fontWeight = "500";
        box.style.lineHeight = "1.5";
        form.appendChild(box);
    }

    if (isError) {
        box.style.background = "rgba(196, 30, 58, 0.15)";
        box.style.border = "1px solid #c41e3a";
        box.style.color = "#ff8a9b";
    } else {
        box.style.background = "rgba(33, 150, 243, 0.15)";
        box.style.border = "1px solid #2196f3";
        box.style.color = "#90caf9";
    }

    box.textContent = message;
}

function initContactEmail() {
    const contactForm = findContactForm();
    if (!contactForm) return;

    // Capture phase ব্যবহার করা হয়েছে যাতে আগের script.js-এর কোনো dummy alert না আসে
    document.addEventListener(
        "submit",
        async (e) => {
            if (e.target !== contactForm) return;
            e.preventDefault();
            e.stopImmediatePropagation();

            const { name, email, subject, message } = getFormValues(contactForm);

            if (!name || !email || !message) {
                showStatus(contactForm, "Please fill in your name, email, and message.", true);
                return;
            }

            if (!WEB3FORMS_ACCESS_KEY || WEB3FORMS_ACCESS_KEY === "PASTE_YOUR_WEB3FORMS_ACCESS_KEY_HERE") {
                showStatus(
                    contactForm,
                    "Setup needed: Paste your Web3Forms Access Key in js/contact-email.js.",
                    true
                );
                return;
            }

            const submitBtn = contactForm.querySelector('button[type="submit"], input[type="submit"], button');
            const originalText = submitBtn ? submitBtn.textContent : "";
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = "Sending...";
            }

            try {
                // 1. সরাসরি তোমার Gmail-এ ইমেইল পাঠাবে
                const res = await fetch("https://api.web3forms.com/submit", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json"
                    },
                    body: JSON.stringify({
                        access_key: WEB3FORMS_ACCESS_KEY,
                        subject: subject ? `[Portfolio] ${subject}` : `New Portfolio Message from ${name}`,
                        from_name: `${name} (Portfolio Contact)`,
                        name,
                        email,
                        replyto: email,
                        message
                    })
                });

                const data = await res.json();
                if (!res.ok || !data.success) {
                    throw new Error(data.message || "Could not send email.");
                }

                // 2. ব্যাকআপ হিসেবে Firebase Firestore-এও সেভ রাখবে
                try {
                    await addDoc(collection(db, "messages"), {
                        name,
                        email,
                        subject: subject || "(No Subject)",
                        message,
                        read: false,
                        createdAt: serverTimestamp()
                    });
                } catch (fsErr) {
                    console.warn("Email sent, Firestore backup skipped:", fsErr);
                }

                showStatus(contactForm, "Thank you! Your message has been sent directly to Reyad's email.");
                contactForm.reset();
            } catch (err) {
                console.error("Contact form error:", err);
                showStatus(contactForm, "Failed to send message. Please try again or email directly.", true);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText || "Send Message";
                }
            }
        },
        true
    );
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initContactEmail);
} else {
    initContactEmail();
}