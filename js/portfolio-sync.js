import { db } from "/js/firebase-config.js";
import {
    collection,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

// ==========================================
// Helpers
// ==========================================
function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function safeUrl(url) {
    if (!url) return "";
    const trimmed = String(url).trim();
    if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)) return trimmed;
    if (/^javascript:/i.test(trimmed)) return "#";
    return "https://" + trimmed;
}

function resolveImgSrc(src) {
    if (!src) return "";
    const trimmed = String(src).trim();
    if (/^(https?:\/\/|data:image\/|\/)/i.test(trimmed)) return trimmed;
    return "/" + trimmed.replace(/^\.?\//, "");
}

function sortNewestFirst(items) {
    return items.sort((a, b) => {
        const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return tB - tA;
    });
}

function isNavOrFooter(el) {
    return Boolean(
        el.closest(
            "header, nav, footer, .navbar, .nav-menu, .mobile-menu, .mobile-nav, .drawer, .sidebar"
        )
    );
}

// Updates text inside an element without deleting FontAwesome/SVG icons
function setTextKeepIcon(el, text) {
    if (!el) return;
    const hasIcon = el.querySelector("i, svg");
    if (!hasIcon) {
        el.textContent = text;
        return;
    }
    const plainSpan = Array.from(el.children).find(
        (c) => (c.tagName === "SPAN" || c.tagName === "STRONG") && !c.querySelector("i, svg")
    );
    if (plainSpan) {
        plainSpan.textContent = text;
        return;
    }
    const textNodes = Array.from(el.childNodes).filter(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0
    );
    if (textNodes.length > 0) {
        textNodes[0].textContent = " " + text + " ";
        for (let i = 1; i < textNodes.length; i++) textNodes[i].textContent = "";
    } else {
        el.appendChild(document.createTextNode(" " + text));
    }
}

function stripDuplicateIds(root) {
    if (root.hasAttribute("id")) root.removeAttribute("id");
    root.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
}

// Finds direct text-bearing leaf elements inside a card
function getTextElements(card, { excludeLinks = true } = {}) {
    const candidates = Array.from(
        card.querySelectorAll("h1, h2, h3, h4, h5, h6, p, span, strong, small, div")
    );
    return candidates.filter((el) => {
        if (excludeLinks && el.closest("a") && el !== card) return false;
        if (el.matches("i, svg, button")) return false;
        // Only pick leaf-ish text elements (no child heading/paragraph/div holding text)
        const hasBlockChild = Array.from(el.children).some((c) =>
            c.matches("h1, h2, h3, h4, h5, h6, p, div, a, ul, ol")
        );
        if (hasBlockChild) return false;
        const text = (el.textContent || "").trim();
        return text.length > 0;
    });
}

// ==========================================
// Smart Existing Grid / Card Template Finder
// ==========================================
function findSectionRootByHeading(regex, { allowModal = false } = {}) {
    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4"));
    const heading = headings.find((h) => {
        if (!allowModal && isNavOrFooter(h)) return false;
        return regex.test((h.textContent || "").trim());
    });
    if (!heading) return null;

    if (allowModal) {
        return (
            heading.closest(".modal-content, .modal-box, .modal-body, .modal, [role='dialog']") ||
            heading.parentElement?.parentElement ||
            heading.parentElement
        );
    }

    return (
        heading.closest("section, main, .section, .container") ||
        heading.parentElement
    );
}

function findBestContainer(root, childMatcher, { skipNavCheck = false } = {}) {
    if (!root) return null;
    const allContainers = [root, ...Array.from(root.querySelectorAll("div, ul, ol, section, main"))];
    let best = null;
    let bestDepth = -1;

    for (const el of allContainers) {
        if (!skipNavCheck && isNavOrFooter(el)) continue;
        const children = Array.from(el.children).filter(
            (c) => !c.matches("script, style, template") && !c.hasAttribute("data-fs-dynamic")
        );
        if (children.length < 2) continue;

        const matchingChildren = children.filter(childMatcher);
        if (matchingChildren.length >= 2) {
            let depth = 0;
            let curr = el;
            while (curr.parentElement) {
                depth++;
                curr = curr.parentElement;
            }
            if (depth > bestDepth) {
                bestDepth = depth;
                best = {
                    container: el,
                    template: matchingChildren[0].cloneNode(true)
                };
            }
        }
    }
    return best;
}

function getStandaloneRoot() {
    return (
        document.querySelector("main") ||
        document.querySelector(".page-content") ||
        document.querySelector("section") ||
        document.body
    );
}

// ==========================================
// Cloned-Card Fillers (100% Same Design)
// ==========================================
function renderIntoClonedGrid(target, items, fillFn) {
    if (!target || !target.container || !target.template) return;

    // Remove old Firestore-injected cards before re-rendering
    target.container
        .querySelectorAll('[data-fs-dynamic="true"]')
        .forEach((node) => node.remove());

    if (!items.length) return;

    // Insert newest items at the start of the EXACT same grid
    const fragment = document.createDocumentFragment();
    for (const item of items) {
        const clone = target.template.cloneNode(true);
        stripDuplicateIds(clone);
        clone.setAttribute("data-fs-dynamic", "true");
        fillFn(clone, item);
        fragment.appendChild(clone);
    }

    target.container.prepend(fragment);

    // Ensure cloned cards aren't stuck invisible if page uses scroll-reveal opacity: 0
    target.container.querySelectorAll('[data-fs-dynamic="true"]').forEach((node) => {
        if (window.getComputedStyle(node).opacity === "0") {
            node.style.opacity = "1";
        }
    });
}

function fillProjectCard(card, item) {
    const img = card.querySelector("img");
    if (img) {
        if (item.image) {
            img.src = resolveImgSrc(item.image);
            img.alt = item.title || "Project";
            img.style.display = "";
        } else {
            img.style.display = "none";
        }
    }

    const heading = card.querySelector("h2, h3, h4");
    if (heading) setTextKeepIcon(heading, item.title || "Untitled Project");

    // Optional description (e.g. on projects.html)
    const descEl = Array.from(card.querySelectorAll("p")).find((p) => !p.closest("a"));
    if (descEl) {
        if (item.description) {
            descEl.textContent = item.description;
            descEl.style.display = "";
        } else {
            descEl.textContent = "";
            descEl.style.display = "none";
        }
    }

    // Optional tech stack tags (e.g. on projects.html)
    const tagContainers = Array.from(card.querySelectorAll("div, ul")).filter((el) => {
        const kids = Array.from(el.children);
        return (
            kids.length >= 2 &&
            kids.every((k) => k.matches("span, li") && !k.querySelector("a, img, h2, h3, h4"))
        );
    });
    if (tagContainers.length > 0 && item.tags !== undefined) {
        const tagBox = tagContainers[0];
        const sampleTag = tagBox.children[0].cloneNode(true);
        const parsedTags = String(item.tags || "")
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
        tagBox.innerHTML = "";
        if (parsedTags.length) {
            parsedTags.forEach((t) => {
                const tagEl = sampleTag.cloneNode(true);
                tagEl.textContent = t;
                tagBox.appendChild(tagEl);
            });
            tagBox.style.display = "";
        } else {
            tagBox.style.display = "none";
        }
    }

    // Links (Live link + optional GitHub link)
    const anchors = Array.from(card.querySelectorAll("a"));
    if (anchors.length === 1) {
        const url = safeUrl(item.liveUrl || item.githubUrl || "#");
        anchors[0].href = url;
        anchors[0].target = "_blank";
        anchors[0].rel = "noopener noreferrer";
    } else if (anchors.length > 1) {
        anchors.forEach((a) => {
            const label = (a.textContent || "").toLowerCase();
            const hrefLower = (a.getAttribute("href") || "").toLowerCase();
            const isGithub =
                label.includes("git") || label.includes("code") || label.includes("repo") || hrefLower.includes("github.com");

            if (isGithub) {
                if (item.githubUrl) {
                    a.href = safeUrl(item.githubUrl);
                    a.target = "_blank";
                    a.rel = "noopener noreferrer";
                    a.style.display = "";
                } else {
                    a.style.display = "none";
                }
            } else {
                if (item.liveUrl) {
                    a.href = safeUrl(item.liveUrl);
                    a.target = "_blank";
                    a.rel = "noopener noreferrer";
                    a.style.display = "";
                } else {
                    a.style.display = "none";
                }
            }
        });
    }
}

function fillCertificateCard(card, item) {
    const img = card.querySelector("img");
    if (img) {
        if (item.image) {
            img.src = resolveImgSrc(item.image);
            img.alt = item.title || "Certificate";
            img.style.display = "";
        } else {
            img.style.display = "none";
        }
    }

    const heading = card.querySelector("h2, h3, h4");
    if (heading) setTextKeepIcon(heading, item.title || "Certificate");

    // Issuer text (usually the <p> or <span> right below the heading)
    const issuerEl = Array.from(card.querySelectorAll("p, span")).find(
        (el) => !el.closest("a") && el !== heading && !el.querySelector("i, svg, a")
    );
    if (issuerEl) {
        issuerEl.textContent = item.issuer || "";
        issuerEl.style.display = item.issuer ? "" : "none";
    }

    const link = card.querySelector("a");
    if (link) {
        if (item.linkUrl) {
            link.href = safeUrl(item.linkUrl);
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            setTextKeepIcon(link, item.buttonText || "View Certificate");
            link.style.display = "";
        } else {
            link.style.display = "none";
        }
    }
}

function fillSiteCard(card, item) {
    const heading = card.querySelector("h2, h3, h4");
    if (heading) setTextKeepIcon(heading, item.title || "Website");

    const descEl = Array.from(card.querySelectorAll("p")).find((p) => !p.closest("a"));
    if (descEl) {
        descEl.textContent = item.description || "";
        descEl.style.display = item.description ? "" : "none";
    }

    const badgeEl = Array.from(card.querySelectorAll("span")).find(
        (s) => !s.closest("a") && !s.querySelector("i, svg") && s !== heading
    );
    if (badgeEl && item.category) {
        badgeEl.textContent = item.category;
    }

    const link = card.tagName === "A" ? card : card.querySelector("a");
    if (link) {
        link.href = safeUrl(item.url || "#");
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    }
}

function fillLinkItem(card, item) {
    const link = card.tagName === "A" ? card : card.querySelector("a");
    if (link) {
        link.href = safeUrl(item.url || "#");
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    }

    const heading = card.querySelector("h2, h3, h4, strong");
    if (heading) {
        setTextKeepIcon(heading, item.title || "Important Link");
        const subEl = getTextElements(card, { excludeLinks: false }).find(
            (el) => el !== heading && !heading.contains(el) && !el.contains(heading)
        );
        if (subEl) {
            setTextKeepIcon(subEl, item.subtitle || "");
            subEl.style.display = item.subtitle ? "" : "none";
        }
        return;
    }

    const slots = getTextElements(card, { excludeLinks: false });
    if (slots.length >= 2) {
        setTextKeepIcon(slots[0], item.title || "Important Link");
        setTextKeepIcon(slots[1], item.subtitle || "");
        slots[1].style.display = item.subtitle ? "" : "none";
    } else if (slots.length === 1) {
        setTextKeepIcon(slots[0], item.title || "Important Link");
    } else if (link) {
        setTextKeepIcon(link, item.title || "Important Link");
    }
}

function fillContactItem(card, item) {
    const link = card.querySelector("a");
    if (link) {
        if (item.actionType === "Info Only" || !item.actionUrl) {
            link.style.display = "none";
        } else {
            link.href = safeUrl(item.actionUrl);
            if (!link.href.startsWith("tel:") && !link.href.startsWith("mailto:")) {
                link.target = "_blank";
                link.rel = "noopener noreferrer";
            }
            setTextKeepIcon(link, item.actionType || "Open");
            link.style.display = "";
        }
    }

    const slots = getTextElements(card, { excludeLinks: true });
    if (slots.length >= 2) {
        setTextKeepIcon(slots[0], item.label || "Contact");
        setTextKeepIcon(slots[1], item.value || "");
    } else if (slots.length === 1) {
        setTextKeepIcon(slots[0], `${item.label || ""}: ${item.value || ""}`.trim());
    }
}

function fillPersonalItem(card, item) {
    const heading = card.querySelector("h2, h3, h4, strong");
    if (heading) setTextKeepIcon(heading, item.title || "Personal");

    const descEl = Array.from(card.querySelectorAll("p")).find((p) => !p.closest("a"));
    if (descEl) {
        descEl.textContent = item.description || "";
    } else {
        const slots = getTextElements(card, { excludeLinks: true }).filter((el) => el !== heading);
        if (slots.length > 0) setTextKeepIcon(slots[0], item.description || "");
    }

    const link = card.querySelector("a");
    if (link) {
        if (item.url) {
            link.href = safeUrl(item.url);
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.style.display = "";
        } else {
            link.style.display = "none";
        }
    }
}

// ==========================================
// Fallback Renderer (only if a page has no repeatable cards)
// ==========================================
function injectFallbackStyles() {
    if (document.getElementById("fs-fallback-styles")) return;
    const style = document.createElement("style");
    style.id = "fs-fallback-styles";
    style.textContent = `
    .fs-fallback-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 20px;
      margin: 20px 0;
    }
    .fs-fallback-card {
      background: rgba(21, 24, 33, 0.92);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      padding: 18px;
      color: inherit;
    }
    .fs-fallback-card h3 { margin: 0 0 8px; font-size: 1.05rem; }
    .fs-fallback-card p { margin: 0 0 12px; opacity: 0.85; line-height: 1.5; white-space: pre-line; }
    .fs-fallback-card a { color: #2196f3; font-weight: 600; text-decoration: none; }
  `;
    document.head.appendChild(style);
}

function renderFallback(root, key, items) {
    injectFallbackStyles();
    let box = document.getElementById(`fs-fallback-${key}`);
    if (!items.length) {
        if (box) box.remove();
        return;
    }
    if (!box) {
        box = document.createElement("div");
        box.id = `fs-fallback-${key}`;
        box.className = "fs-fallback-grid";
        const heading = root.querySelector("h1, h2");
        if (heading) heading.insertAdjacentElement("afterend", box);
        else root.prepend(box);
    }
    box.innerHTML = items
        .map((item) => {
            const title = item.title || item.label || "Item";
            const body = item.description || item.value || item.subtitle || item.issuer || "";
            const url = item.liveUrl || item.linkUrl || item.url || item.actionUrl || "";
            return `
        <div class="fs-fallback-card">
          <h3>${escapeHtml(title)}</h3>
          ${body ? `<p>${escapeHtml(body)}</p>` : ""}
          ${url ? `<a href="${escapeHtml(safeUrl(url))}" target="_blank" rel="noopener noreferrer">Open &rarr;</a>` : ""}
        </div>
      `;
        })
        .join("");
}

// ==========================================
// Real-Time Firestore Subscriptions
// ==========================================
function subscribeCollection(colName, onData) {
    onSnapshot(
        collection(db, colName),
        (snap) => {
            const items = sortNewestFirst(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
            onData(items);
        },
        (err) => {
            console.error(`[Portfolio Sync] Error reading "${colName}":`, err);
        }
    );
}

function initPortfolioSync() {
    const path = window.location.pathname.toLowerCase();

    const isProjectsPage = path.includes("projects");
    const isSitesPage = path.includes("sites");
    const isLinksPage = path.includes("links");
    const isContactsPage = path.includes("contact");
    const isPersonalPage = path.includes("personal");
    const isThesisPage = path.includes("thesis");
    const isHomePage =
        !isProjectsPage &&
        !isSitesPage &&
        !isLinksPage &&
        !isContactsPage &&
        !isPersonalPage &&
        !isThesisPage;

    // 1. HOME PAGE (index.html)
    if (isHomePage) {
        // Projects Grid
        const projectsRoot =
            document.getElementById("projects") || findSectionRootByHeading(/^projects$/i);
        const projectsTarget = findBestContainer(
            projectsRoot,
            (c) => Boolean(c.querySelector("img") && c.querySelector("a"))
        );
        if (projectsTarget) {
            subscribeCollection("projects", (items) => {
                const featured = items.filter((p) => p.featured !== false);
                renderIntoClonedGrid(projectsTarget, featured, fillProjectCard);
            });
        }

        // Certificates Grid
        const certsRoot =
            document.getElementById("certificates") ||
            document.getElementById("certifications") ||
            findSectionRootByHeading(/certifications|certificates/i);
        const certsTarget = findBestContainer(
            certsRoot,
            (c) => Boolean(c.querySelector("img") && c.querySelector("a"))
        );
        if (certsTarget) {
            subscribeCollection("certificates", (items) => {
                renderIntoClonedGrid(certsTarget, items, fillCertificateCard);
            });
        }

        // Quick-Menu Modals inside index.html (Sites, Links, Contacts)
        const sitesModalRoot = findSectionRootByHeading(/sites\s*&\s*web\s*applications/i, {
            allowModal: true
        });
        const sitesModalTarget = findBestContainer(
            sitesModalRoot,
            (c) => Boolean(c.querySelector("h3, h4") && c.querySelector("a")),
            { skipNavCheck: true }
        );
        if (sitesModalTarget) {
            subscribeCollection("sites", (items) => {
                renderIntoClonedGrid(sitesModalTarget, items, fillSiteCard);
            });
        }

        const linksModalRoot = findSectionRootByHeading(/profiles\s*&\s*important\s*links/i, {
            allowModal: true
        });
        const linksModalTarget = findBestContainer(
            linksModalRoot,
            (c) => c.tagName === "A" || Boolean(c.querySelector("a")),
            { skipNavCheck: true }
        );
        if (linksModalTarget) {
            subscribeCollection("links", (items) => {
                renderIntoClonedGrid(linksModalTarget, items, fillLinkItem);
            });
        }

        const contactsModalRoot = findSectionRootByHeading(/all\s*contact\s*numbers/i, {
            allowModal: true
        });
        const contactsModalTarget = findBestContainer(
            contactsModalRoot,
            (c) => Boolean(c.querySelector("a") && (c.textContent || "").trim().length > 3),
            { skipNavCheck: true }
        );
        if (contactsModalTarget) {
            subscribeCollection("contacts", (items) => {
                renderIntoClonedGrid(contactsModalTarget, items, fillContactItem);
            });
        }
    }

    // 2. PROJECTS SUBPAGE (projects.html)
    if (isProjectsPage) {
        const root = getStandaloneRoot();
        const target = findBestContainer(
            root,
            (c) => Boolean(c.querySelector("h2, h3, h4") && c.querySelector("a"))
        );
        subscribeCollection("projects", (items) => {
            if (target) renderIntoClonedGrid(target, items, fillProjectCard);
            else renderFallback(root, "projects", items);
        });
    }

    // 3. SITES SUBPAGE (sites.html)
    if (isSitesPage) {
        const root = getStandaloneRoot();
        const target = findBestContainer(
            root,
            (c) => Boolean((c.querySelector("h2, h3, h4") || c.tagName === "A") && (c.tagName === "A" || c.querySelector("a")))
        );
        subscribeCollection("sites", (items) => {
            if (target) renderIntoClonedGrid(target, items, fillSiteCard);
            else renderFallback(root, "sites", items);
        });
    }

    // 4. LINKS SUBPAGE (links.html)
    if (isLinksPage) {
        const root = getStandaloneRoot();
        const target = findBestContainer(
            root,
            (c) => c.tagName === "A" || Boolean(c.querySelector("a"))
        );
        subscribeCollection("links", (items) => {
            if (target) renderIntoClonedGrid(target, items, fillLinkItem);
            else renderFallback(root, "links", items);
        });
    }

    // 5. CONTACT NUMBERS SUBPAGE (all-contact-number.html)
    if (isContactsPage) {
        const root = getStandaloneRoot();
        const target = findBestContainer(
            root,
            (c) => Boolean(c.querySelector("a") && (c.textContent || "").trim().length > 3)
        );
        subscribeCollection("contacts", (items) => {
            if (target) renderIntoClonedGrid(target, items, fillContactItem);
            else renderFallback(root, "contacts", items);
        });
    }

    // 6. PERSONAL SUBPAGE (personal.html)
    if (isPersonalPage) {
        const root = getStandaloneRoot();
        const target = findBestContainer(
            root,
            (c) => Boolean(c.querySelector("h2, h3, h4, strong") && (c.textContent || "").trim().length > 8)
        );
        subscribeCollection("personal", (items) => {
            if (target) renderIntoClonedGrid(target, items, fillPersonalItem);
            else renderFallback(root, "personal", items);
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPortfolioSync);
} else {
    initPortfolioSync();
}