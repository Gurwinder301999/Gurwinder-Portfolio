#!/usr/bin/env python3
"""Builds assets/Gurwinder-Singh-Resume.pdf from the content published on the portfolio site.

Requires reportlab and (optionally) segno for the QR code:
    python3 -m venv /tmp/pdfenv
    /tmp/pdfenv/bin/pip install reportlab segno
Run from the repository root:  /tmp/pdfenv/bin/python scripts/build-resume.py
"""

import os

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    BaseDocTemplate,
    Flowable,
    Frame,
    HRFlowable,
    KeepTogether,
    NextPageTemplate,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

PAGE_W, PAGE_H = A4
SIDE = 15 * mm

CHARCOAL = HexColor("#2E3033")
CHARCOAL_DEEP = HexColor("#232528")
CARAMEL = HexColor("#E08A34")
CARAMEL_SOFT = HexColor("#C9782C")
INK = HexColor("#26282B")
MUTED = HexColor("#666B72")
HAIRLINE = HexColor("#D8DADE")

FONT_DIR = "/usr/share/fonts/truetype/dejavu"
REGULAR = os.path.join(FONT_DIR, "DejaVuSans.ttf")
BOLD = os.path.join(FONT_DIR, "DejaVuSans-Bold.ttf")
if os.path.exists(REGULAR) and os.path.exists(BOLD):
    pdfmetrics.registerFont(TTFont("Body", REGULAR))
    pdfmetrics.registerFont(TTFont("Body-Bold", BOLD))
    pdfmetrics.registerFontFamily("Body", normal="Body", bold="Body-Bold")
else:
    # DejaVu is missing: fall back to the built-in Helvetica pair so the build still runs.
    pdfmetrics.registerFontFamily("Body", normal="Helvetica", bold="Helvetica-Bold")

NAME = "GURWINDER SINGH"
ROLE = "IT Support Engineer & Developer"
CONTACT = (
    "Janakpuri East, New Delhi 110058  ·  +91 87189 09145  ·  gursingh301999@gmail.com"
    "  ·  linkedin.com/in/gurwinder07"
)
SITE = "gurwinder-portfolio.vercel.app"

# Square head-and-shoulders crop of frames/frame_000000.jpg, committed alongside the PDF.
PHOTO = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "resume-portrait.jpg")

SUMMARY = (
    "IT Support Engineer based in Janakpuri East, New Delhi, with 3 years of hands-on experience in "
    "desktop support, network administration, VoIP deployment, and Windows and Linux system "
    "administration. Currently keeps end users and infrastructure at Cromptech Integrated Solutions "
    "provisioned, documented, and online. Completed CCNA training at PyNet Labs in 2025; work "
    "spans 14 documented projects, 60+ VoIP endpoints provisioned, and 99.9% telecom uptime kept."
)

HIGHLIGHTS = (
    "3 years hands-on  ·  60+ VoIP endpoints provisioned  ·  14 projects documented  ·  "
    "99.9% telecom uptime kept"
)

SKILLS = [
    (
        "End-User & Service Desk",
        "Desktop & end-user support · Active Directory user lifecycle · Ticketing, SLAs & "
        "preventive maintenance · User training · Remote support (RDP / VNC / AnyDesk)",
    ),
    (
        "Network Infrastructure",
        "TCP/IP, LAN / WAN, DHCP, DNS & VLANs · Structured cabling & hardware installation · "
        "PoE switches, IP CCTV & enterprise Wi-Fi · Access control · CDP / LLDP discovery",
    ),
    (
        "Cisco Networking (CCNA)",
        "Routing & switching · Subnetting and VLSM · VLANs and inter-VLAN routing · OSPF and static "
        "routes · ACLs and NAT · Device hardening · Cisco IOS and Packet Tracer labs",
    ),
    (
        "Telephony & VoIP",
        "Asterisk IP-PBX · PJSIP · SIP / RTP · IP desk phones & SIP endpoints · Extension "
        "provisioning · Dial plans · Fail2ban SIP protection",
    ),
    (
        "Systems & Tools",
        "Windows 10 / 11 & Windows Server · Rocky Linux & CentOS · Microsoft 365 & Office apps · "
        "CIS-style hardening benchmarks",
    ),
]

EXPERIENCE = [
    {
        "title": "IT Support Engineer",
        "org": "Cromptech Integrated Solutions Pvt. Ltd. · Delhi",
        "meta": "Dec 2024 — Present",
        "points": [
            "Support end users on desktops, laptops, printers, and network devices across the Delhi office.",
            "Run VoIP server operations: extension provisioning, dial plan changes, and SIP endpoint support.",
            "Handle user provisioning, preventive maintenance, and LAN / WAN troubleshooting.",
            "Watch logs and performance to hold telecom uptime at 99.9%.",
            "Keep asset records, runbooks, and preventive maintenance schedules current.",
        ],
    },
]

PROJECTS = [
    (
        "Dalmia Bros. — 10+ IP Phone Configuration & Server Security",
        "VoIP & Security · Delhi",
        "Configured 10+ IP phones on a dedicated IP-PBX with extension provisioning, VLAN isolation, "
        "and hardened server security: firewall ACLs, Fail2ban SIP protection, and access controls.",
    ),
    (
        "Aries Fashion, Gurgaon — CP Plus NVR, Common Server & 20+ IP Phones",
        "Security, CCTV & VoIP · Gurgaon",
        "Configured a CP Plus NVR with 20+ IP cameras, full common server setup, and 20+ IP phones on "
        "static IPs for reliable segmentation, recording, and uninterrupted voice communication.",
    ),
    (
        "Dalmia Bros. — 30+ Endpoint VoIP Rollout",
        "VoIP & Telephony · Jul 2026 — Present",
        "Ran the rollout end to end, from structured cabling and hardware install through server "
        "configuration to 30+ live IP phones, every extension provisioned, tested, and handed over.",
    ),
    (
        "TDI Bhikaji Cama Place — IP Telephony & SIP Provisioning",
        "VoIP & Telephony · Jun 2026 — Present",
        "Replaced legacy lines with a scalable VoIP platform: physical endpoints, voice VLAN "
        "segregation, automated extension provisioning, and a zero-downtime dial plan cutover.",
    ),
    (
        "LG House, Civil Lines — Asterisk Server on Rocky Linux",
        "VoIP & Telephony · May — Jun 2025",
        "Engineered the Asterisk IP-PBX on Rocky Linux with 25+ endpoints, hardened security rules, "
        "tuned kernel networking, and continuous log monitoring.",
    ),
    (
        "Chhattisgarh Bhawan — CCTV, Wi-Fi & Access Control",
        "Security & CCTV · Jan — Jun 2026",
        "Delivered a building-wide build in one coordinated project: IP CCTV, a secure segmented data "
        "network, enterprise Wi-Fi, and biometric access control, commissioned and handed over.",
    ),
    (
        "Linux Hardening Baseline — Rocky & CentOS",
        "Security · 2025 — Ongoing",
        "Wrote a repeatable hardening script that applies the same documented controls to every Rocky "
        "and CentOS host and prints exactly what it changed, so state is verified rather than assumed.",
    ),
    (
        "Network Topology Mapper — Live Discovery & Diagrams",
        "Networking · 2025 — Ongoing",
        "Queries switches and routers for neighbour tables and address plans, then generates the "
        "diagram from that live data, so documentation becomes a by-product of the network.",
    ),
    (
        "Service Desk & Home Lab — Network Lab + SLA Desk",
        "Networking · Ongoing, self-driven",
        "Runs an isolated home lab with multi-subnet LAN / WAN routing, firewall ACLs, an Active "
        "Directory domain, and a self-hosted Asterisk PBX alongside a multi-tier SLA service desk.",
    ),
    (
        "VoIP Call Quality Monitor — Packet Loss & Jitter",
        "Automation · 2025 — Ongoing",
        "Samples Asterisk call detail records and interface counters on a schedule, then scores each "
        "call so a quality drop shows up as a number instead of an opinion.",
    ),
    (
        "Service Desk Automation Bot — Ticket Triage",
        "Automation · 2025 — Ongoing",
        "Recognises recurring ticket patterns, runs the first-line checks automatically, and either "
        "resolves the ticket or hands a human the diagnostic output.",
    ),
    (
        "AD Onboarding Automation — User Lifecycle",
        "Automation · 2025 — Ongoing",
        "Scripts onboarding and offboarding from one definition of the account: idempotent, disable "
        "before delete, and safe to re-run after a half-finished step.",
    ),
    (
        "Backup & Restore Runbook — 3-2-1 Backups & Drills",
        "Infrastructure · 2025 — Ongoing",
        "Pairs 3-2-1 backups with scheduled restore drills, so recovery time is a measured figure and "
        "the restore procedure is one that has actually been performed.",
    ),
    (
        "IT Asset Inventory Dashboard — Self-hosted",
        "Infrastructure · 2025 — Ongoing",
        "Records hostname, model, serial, assigned user, subnet, and warranty end date, then surfaces "
        "expiring warranties and unassigned devices automatically.",
    ),
]

SERVICES = [
    ("IT Support & Desktop Support", "Desktops, laptops, printers and peripherals, resolved fast."),
    ("Network Setup & Administration", "LAN / WAN, DHCP, DNS, VLANs and enterprise Wi-Fi."),
    ("VoIP / IP-PBX Deployment", "Asterisk servers, SIP endpoints and dial plans."),
    ("Windows & Linux Server Admin", "Active Directory, hardening and log monitoring."),
    ("IP CCTV & Access Control", "Cameras, PoE switching and biometric access control."),
    ("Ticketing, SLAs & Documentation", "Asset records, maintenance schedules and remote support."),
]

# Keyed by the position of the matching entry in PROJECTS.
HOW_IT_WORKS = {
    2: (
        "VoIP call flow — SIP, RTP and the dial plan",
        "An IP desk phone is a small computer: when a call starts it sends a SIP message to the call "
        "server, which decides whether the number is an internal extension, a department ring group or "
        "an outside line, then routes the call and tells both phones where to send their audio.",
    ),
    3: (
        "Handsets that configure themselves",
        "DHCP options 66 and 150 are the mechanism: a new handset asks for an address, and those two "
        "options tell it where to fetch its configuration file from. QoS then marks voice packets so "
        "the switch forwards them ahead of ordinary file and web traffic when the link gets busy.",
    ),
    4: (
        "Asterisk in place of the hardware exchange",
        "Asterisk is software that replaces a phone exchange: PJSIP channels manage registered "
        "handsets, RTP carries the audio, and the dial plan decides where a dialled number goes. "
        "Fail2ban watches the auth log for repeated failed SIP logins and blocks those addresses.",
    ),
    5: (
        "Cameras over PoE, on their own segment",
        "A PoE switch sends power and data down one cable, so each camera needs a single outlet "
        "instead of a data point plus a power socket. Because an IP camera records digitally and "
        "sends video over the network, live view and remote playback work from a browser or a phone.",
    ),
    6: (
        "Idempotence makes hardening safe to re-run",
        "A hardening script that has already run changes nothing on its second pass, so it can be "
        "applied to a new host, re-applied during patching and scheduled as an audit. CIS benchmarks "
        "are the reference because they are published consensus rather than personal preference.",
    ),
    7: (
        "Discovery from the wire, not from guesswork",
        "CDP and LLDP let devices announce themselves to directly connected neighbours, so one query "
        "returns what is physically attached to a port. Combining that neighbour table with interface "
        "addresses separates a genuine link from two devices that share a segment.",
    ),
    8: (
        "A lab that lets you break things first",
        "Anything planned for a client is built and broken on purpose in the home lab first, so the "
        "failure costs a Saturday instead of a production incident. Two NICs on the firewall make it "
        "behave like a real site: one faces an isolated subnet standing in for the internet.",
    ),
    9: (
        "The three numbers that decide intelligibility",
        "Every finished call leaves a call detail record, written whether it succeeded or failed. "
        "Packet loss, jitter and latency decide whether a call is intelligible, and because codecs "
        "conceal small amounts of all three, a call often sounds acceptable on alarming numbers.",
    ),
    10: (
        "Triage that escalates instead of guessing",
        "Ticket text is matched against known signatures and the confidence of that match decides what "
        "happens: a strong match runs its checks, a weak one is escalated. Each signature names the "
        "checks to run rather than the answer to report, which makes an automated fix defensible.",
    ),
    11: (
        "One definition, two directions",
        "Group membership decides what a user can actually reach, and it is where hand-built accounts "
        "go wrong. Onboarding and offboarding are scripted from one definition of the person, so a "
        "change to it applies to both directions at once.",
    ),
    12: (
        "Backups that are restored, not just written",
        "The 3-2-1 rule is a shape rather than a product: three copies, two media types, one kept off "
        "site. Scheduling matters more than tooling, and restore drills turn recovery time into a "
        "measured figure instead of an estimate.",
    ),
    13: (
        "An inventory that is found again",
        "A device record is worth keeping only if it answers the support question that actually "
        "arrives: hostname, model, serial, assigned user, subnet and warranty end date. Remaining "
        "coverage is calculated at read time, so the dashboard shows what is true today.",
    ),
}

EDUCATION = [
    {
        "title": "CCNA Training — Cisco Certified Network Associate track",
        "org": "PyNet Labs",
        "meta": "2025",
        "points": [
            "Routing and switching, subnetting and VLAN design, OSPF, access control lists, NAT and "
            "device hardening, practised on Cisco lab topologies.",
        ],
    },
    {
        "title": "BCA with AI Engineering — 80%",
        "org": "Punjabi University, Patiala",
        "meta": "2020 — 2024",
        "points": [
            "Bachelor of Computer Applications with a specialisation in AI Engineering, supported by a "
            "self-built home lab for LAN / WAN, firewall, and self-hosted VoIP experiments.",
        ],
    },
]

body = ParagraphStyle(
    "body", fontName="Body", fontSize=8.9, leading=13.2, color=INK, alignment=TA_JUSTIFY
)
small = ParagraphStyle("small", fontName="Body", fontSize=8.5, leading=12.6, color=MUTED)
skill_label = ParagraphStyle(
    "skill_label", fontName="Body-Bold", fontSize=8.6, leading=12.8, color=CHARCOAL
)
skill_value = ParagraphStyle(
    "skill_value", fontName="Body", fontSize=8.6, leading=12.8, color=INK
)
entry_title = ParagraphStyle(
    "entry_title", fontName="Body-Bold", fontSize=9.0, leading=12.6, color=CHARCOAL
)
entry_meta = ParagraphStyle(
    "entry_meta", fontName="Body", fontSize=8.1, leading=13.2, color=CARAMEL_SOFT
)
detail_label = ParagraphStyle(
    "detail_label", fontName="Body-Bold", fontSize=7.9, leading=11.0, color=CARAMEL_SOFT
)
detail_body = ParagraphStyle(
    "detail_body",
    fontName="Body",
    fontSize=8.1,
    leading=11.6,
    color=MUTED,
    alignment=TA_JUSTIFY,
    spaceBefore=1,
)
bullet = ParagraphStyle(
    "bullet",
    parent=body,
    fontSize=8.6,
    leading=12.4,
    leftIndent=9,
    bulletIndent=0,
    spaceAfter=1.6,
)


def draw_tracked(c, x, y, text, font, size, tracking):
    """Draw text with letter spacing (Canvas.setCharSpace is not available on every build)."""
    t = c.beginText()
    t.setFont(font, size)
    t.setCharSpace(tracking)
    t.setTextOrigin(x, y)
    t.textOut(text)
    c.drawText(t)
    reset = c.beginText()
    reset.setFont(font, size)
    reset.setCharSpace(0)
    c.drawText(reset)


class SectionHeading(Flowable):
    """Caramel eyebrow text over a hairline rule, matching the site's section labels."""

    def __init__(self, text, width, space_before=9.5):
        Flowable.__init__(self)
        self.text = text
        self.width = width
        self.space_before = space_before
        self.height = 15

    def wrap(self, avail_width, avail_height):
        self.width = avail_width
        return avail_width, self.height + self.space_before

    def draw(self):
        c = self.canv
        c.saveState()
        c.setFillColor(CARAMEL_SOFT)
        draw_tracked(c, 0, 5.5, self.text.upper(), "Body-Bold", 7.9, 1.5)
        c.setStrokeColor(HAIRLINE)
        c.setLineWidth(0.6)
        c.line(0, 0.5, self.width, 0.5)
        c.restoreState()


class PortfolioCard(Flowable):
    """Closing card: live portfolio link, contact links and a QR code."""

    HEIGHT = 96

    def __init__(self, width, url=SITE, email="gursingh301999@gmail.com",
                 linkedin="linkedin.com/in/gurwinder07"):
        Flowable.__init__(self)
        self.width = width
        self.url = url
        self.email = email
        self.linkedin = linkedin
        self.matrix = None
        try:
            import segno

            self.matrix = segno.make(url, error="m").matrix
        except Exception:
            self.matrix = None

    def wrap(self, avail_width, avail_height):
        self.width = avail_width
        return avail_width, self.HEIGHT

    def draw(self):
        c = self.canv
        c.saveState()

        c.setFillColor(HexColor("#F5F6F7"))
        c.setStrokeColor(HexColor("#E3E5E8"))
        c.setLineWidth(0.7)
        c.roundRect(0, 0, self.width, self.HEIGHT, 7, stroke=1, fill=1)

        pad = 14
        qr_size = 62
        text_x = pad

        c.setFillColor(CARAMEL_SOFT)
        draw_tracked(c, text_x, self.HEIGHT - 20, "PORTFOLIO & CASE STUDIES", "Body-Bold", 7.4, 1.3)

        c.setFillColor(CHARCOAL)
        c.setFont("Body-Bold", 11.2)
        c.drawString(text_x, self.HEIGHT - 36, self.url)

        c.setFillColor(MUTED)
        c.setFont("Body", 8.2)
        c.drawString(
            text_x,
            self.HEIGHT - 50,
            "14 documented projects  ·  VoIP, CCTV, networking and automation write-ups",
        )
        c.drawString(
            text_x,
            self.HEIGHT - 62,
            self.email + "  ·  " + self.linkedin,
        )

        if self.matrix is not None:
            rows = len(self.matrix)
            module = qr_size / rows
            qx = self.width - pad - qr_size
            qy = (self.HEIGHT - qr_size) / 2
            c.setFillColor(HexColor("#FFFFFF"))
            c.roundRect(qx - 5, qy - 5, qr_size + 10, qr_size + 10, 4, stroke=0, fill=1)
            c.setFillColor(CHARCOAL_DEEP)
            for r, row in enumerate(self.matrix):
                for col, dark in enumerate(row):
                    if dark:
                        c.rect(
                            qx + col * module,
                            qy + qr_size - (r + 1) * module,
                            module + 0.15,
                            module + 0.15,
                            stroke=0,
                            fill=1,
                        )
        else:
            c.setFillColor(MUTED)
            c.setFont("Body", 7.4)
            c.drawRightString(self.width - pad, self.HEIGHT / 2, self.url)

        c.restoreState()


def footer(c, doc):
    c.saveState()
    c.setFillColor(MUTED)
    c.setFont("Body", 7.2)
    c.drawString(SIDE, 12 * mm - 6, NAME.title() + "  ·  " + SITE)
    c.drawRightString(PAGE_W - SIDE, 12 * mm - 6, "Page %d" % doc.page)
    c.restoreState()


def header_first(c, doc):
    band = 34 * mm
    c.saveState()
    c.setFillColor(CHARCOAL)
    c.rect(0, PAGE_H - band, PAGE_W, band, stroke=0, fill=1)
    c.setFillColor(CARAMEL)
    c.rect(0, PAGE_H - band, PAGE_W, 2.2, stroke=0, fill=1)

    c.setFillColor(HexColor("#FFFFFF"))
    draw_tracked(c, SIDE, PAGE_H - 15.5 * mm, NAME, "Body-Bold", 21, 2.6)

    c.setFillColor(CARAMEL)
    draw_tracked(c, SIDE, PAGE_H - 22.6 * mm, ROLE.upper(), "Body-Bold", 9.6, 0.9)

    photo_d = 24 * mm
    photo_cx = PAGE_W - SIDE - photo_d / 2 - 1
    photo_cy = PAGE_H - band / 2
    text_w = PAGE_W - 2 * SIDE - photo_d - 8 * mm
    if os.path.exists(PHOTO):
        c.saveState()
        clip = c.beginPath()
        clip.circle(photo_cx, photo_cy, photo_d / 2)
        c.clipPath(clip, stroke=0, fill=0)
        c.drawImage(
            PHOTO,
            photo_cx - photo_d / 2,
            photo_cy - photo_d / 2,
            width=photo_d,
            height=photo_d,
            mask=None,
        )
        c.restoreState()
        c.setStrokeColor(CARAMEL)
        c.setLineWidth(1.6)
        c.circle(photo_cx, photo_cy, photo_d / 2 + 2, stroke=1, fill=0)

    c.setFillColor(HexColor("#C4C7CC"))
    size = 7.8
    while size > 5.2 and pdfmetrics.stringWidth(CONTACT, "Body", size) > text_w:
        size -= 0.15
    c.setFont("Body", size)
    c.drawString(SIDE, PAGE_H - 28.6 * mm, CONTACT)
    c.restoreState()


def header_rest(c, doc):
    c.saveState()
    c.setFillColor(CHARCOAL)
    c.rect(0, PAGE_H - 13 * mm, PAGE_W, 13 * mm, stroke=0, fill=1)
    c.setFillColor(CARAMEL)
    c.rect(0, PAGE_H - 13 * mm, PAGE_W, 1.4, stroke=0, fill=1)
    c.setFillColor(HexColor("#FFFFFF"))
    draw_tracked(c, SIDE, PAGE_H - 8.4 * mm, NAME, "Body-Bold", 9.5, 1.6)
    c.setFillColor(HexColor("#A9ADB3"))
    c.setFont("Body", 7.6)
    c.drawRightString(PAGE_W - SIDE, PAGE_H - 8.4 * mm, SITE)
    c.restoreState()


def on_first(c, doc):
    header_first(c, doc)
    footer(c, doc)


def on_rest(c, doc):
    header_rest(c, doc)
    footer(c, doc)


def entry(title, meta, points, width, desc=None):
    """Bold title on the left, caramel meta on the right, then optional bullets."""
    t = Paragraph(title, entry_title)
    m = Paragraph(meta, entry_meta)
    table = Table([[t, m]], colWidths=[width * 0.61, width * 0.39])
    table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (0, 0), 12),
                ("RIGHTPADDING", (1, 0), (1, 0), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
            ]
        )
    )
    out = [table]
    if desc:
        out.append(Paragraph(desc, body))
    for p in points:
        out.append(Paragraph(p, bullet, bulletText="•"))
    return out


def build(out_path):
    content_w = PAGE_W - 2 * SIDE
    doc = BaseDocTemplate(
        out_path,
        pagesize=A4,
        leftMargin=SIDE,
        rightMargin=SIDE,
        topMargin=14 * mm,
        bottomMargin=16 * mm,
        title="Gurwinder Singh — IT Support Engineer & Developer",
        author="Gurwinder Singh",
        subject="Resume",
        creator="Gurwinder Portfolio",
    )
    first_frame = Frame(
        SIDE, 16 * mm, content_w, PAGE_H - 34 * mm - 16 * mm, id="first",
        leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0,
    )
    rest_frame = Frame(
        SIDE, 16 * mm, content_w, PAGE_H - 13 * mm - 16 * mm - 3 * mm, id="rest",
        leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0,
    )
    doc.addPageTemplates(
        [
            PageTemplate(id="first", frames=[first_frame], onPage=on_first),
            PageTemplate(id="rest", frames=[rest_frame], onPage=on_rest),
        ]
    )

    story = [NextPageTemplate("rest")]

    story.append(SectionHeading("Professional Summary", content_w, space_before=0))
    story.append(Paragraph(SUMMARY, body))
    story.append(Spacer(1, 4))
    story.append(Paragraph(HIGHLIGHTS, small))

    story.append(SectionHeading("Technical Skills", content_w))
    rows = [
        [Paragraph(label, skill_label), Paragraph(value, skill_value)]
        for label, value in SKILLS
    ]
    skills_table = Table(rows, colWidths=[content_w * 0.27, content_w * 0.73])
    skills_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 1.6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1.6),
            ]
        )
    )
    story.append(skills_table)

    story.append(SectionHeading("Professional Experience", content_w))
    for job in EXPERIENCE:
        story.append(Paragraph(job["title"], entry_title))
        meta_row = Table(
            [[Paragraph(job["org"], small), Paragraph(job["meta"], entry_meta)]],
            colWidths=[content_w * 0.65, content_w * 0.35],
        )
        meta_row.setStyle(
            TableStyle(
                [
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                    ("TOPPADDING", (0, 0), (-1, -1), 0),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                ]
            )
        )
        story.append(meta_row)
        for p in job["points"]:
            story.append(Paragraph(p, bullet, bulletText="•"))

    services = [
        Paragraph("<b>" + name + "</b> — " + line, bullet, bulletText="•")
        for name, line in SERVICES
    ]
    story.append(KeepTogether([SectionHeading("Services", content_w)] + services[:1]))
    story.extend(services[1:])

    edu_blocks = []
    for edu in EDUCATION:
        block = [Paragraph(edu["title"], entry_title)]
        edu_meta = Table(
            [[Paragraph(edu["org"], small), Paragraph(edu["meta"], entry_meta)]],
            colWidths=[content_w * 0.65, content_w * 0.35],
        )
        edu_meta.setStyle(
            TableStyle(
                [
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                    ("TOPPADDING", (0, 0), (-1, -1), 0),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                ]
            )
        )
        block.append(edu_meta)
        for point in edu["points"]:
            block.append(Paragraph(point, bullet, bulletText="•"))
        edu_blocks.append(block)

    story.append(
        KeepTogether([SectionHeading("Education & Training", content_w)] + edu_blocks[0])
    )
    for block in edu_blocks[1:]:
        story.append(Spacer(1, 6))
        story.append(KeepTogether(block))

    def project_parts(index, title, meta, desc):
        """Entry + its explainer heading stay together; the explainer text may flow on."""
        head = entry(title, meta, [], content_w, desc=desc)
        detail = []
        if index in HOW_IT_WORKS:
            label, body_text = HOW_IT_WORKS[index]
            head = head + [Spacer(1, 2), Paragraph("How it works — " + label, detail_label)]
            detail = [Paragraph(body_text, detail_body)]
        return head, detail

    first_head, first_detail = project_parts(0, *PROJECTS[0])
    story.append(
        KeepTogether([SectionHeading("Projects", content_w)] + first_head + first_detail)
    )

    for index, (title, meta, desc) in enumerate(PROJECTS[1:], start=1):
        head, detail = project_parts(index, title, meta, desc)
        story.append(Spacer(1, 5.5))
        story.append(KeepTogether(head))
        story.extend(detail)

    story.append(Spacer(1, 12))
    story.append(PortfolioCard(content_w))

    doc.build(story)
    return out_path


if __name__ == "__main__":
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    target = os.path.join(here, "assets", "Gurwinder-Singh-Resume.pdf")
    build(target)
    print("wrote", target)
