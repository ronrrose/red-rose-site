import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Red Rose Technologies: Secure AI, Automation and IT for Regulated Industries";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Brand tokens (Red Rose document brand): Wine, Wine 2, Blush, Muted, Rule.
const WINE = "#1A0306";
const WINE2 = "#280F12";
const BLUSH = "#F3C3C0";
const MUTED = "#C9B9BA";
const RULE = "#4A2227";

// The official emblem, served from /public/brand.
const EMBLEM = "https://www.redrosetechnologies.com/brand/red-rose-technologies-emblem-cropped.png";

// Red Hat Display and Red Hat Text (SIL Open Font License, see og-fonts/OFL.txt).
// Each URL is a literal so the bundler includes the file.
const load = (url: URL) => fetch(url).then((r) => r.arrayBuffer());

export default async function OGImage() {
  const [display, text, textBold] = await Promise.all([
    load(new URL("./og-fonts/RedHatDisplay-ExtraBold.ttf", import.meta.url)),
    load(new URL("./og-fonts/RedHatText-Regular.ttf", import.meta.url)),
    load(new URL("./og-fonts/RedHatText-Bold.ttf", import.meta.url)),
  ]);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 88px",
          background: `linear-gradient(135deg, ${WINE} 0%, ${WINE2} 100%)`,
          fontFamily: "Red Hat Text",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: "760px" }}>
          <div style={{ display: "flex", fontSize: "22px", letterSpacing: "4px", color: BLUSH, fontWeight: 700 }}>
            RED ROSE TECHNOLOGIES
          </div>
          <div
            style={{
              display: "flex",
              marginTop: "24px",
              fontFamily: "Red Hat Display",
              fontSize: "58px",
              fontWeight: 800,
              color: "white",
              lineHeight: 1.1,
            }}
          >
            Secure AI, Automation and IT for Regulated Industries
          </div>
          <div style={{ display: "flex", marginTop: "24px", fontSize: "23px", color: MUTED, lineHeight: 1.4 }}>
            Healthcare | Dental | Financial Services | Professional Services
          </div>
          <div style={{ display: "flex", marginTop: "40px", height: "1px", width: "560px", background: RULE }} />
          <div style={{ display: "flex", marginTop: "24px", fontSize: "20px", color: MUTED }}>
            Microsoft Partner (ID 6963034) · Lakewood Ranch, FL · Serving clients nationwide
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={EMBLEM} width={270} height={311} alt="" style={{ display: "flex" }} />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Red Hat Display", data: display, weight: 800, style: "normal" },
        { name: "Red Hat Text", data: text, weight: 400, style: "normal" },
        { name: "Red Hat Text", data: textBold, weight: 700, style: "normal" },
      ],
    }
  );
}
