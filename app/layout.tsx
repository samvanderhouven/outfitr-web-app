import type { Metadata } from "next";
import "./globals.css";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/config";
import Script from "next/script";

const IMPACT_SITE_VERIFICATION = "70758752-03bc-4973-8da5-6dbf05f93d87";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://app.outfitr.nl";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    type: "website",
    images: [{ url: "/brand/logo-mark.png" }],
  },
  twitter: {
    card: "summary",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="nl" className="h-full antialiased">
      <head>
        {/* impact.com ownership check for app.outfitr.nl. impact's snippet
            uses a `value` attribute; `content` is added for standard parsers. */}
        <meta
          name="impact-site-verification"
          content={IMPACT_SITE_VERIFICATION}
          {...{ value: IMPACT_SITE_VERIFICATION }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <Script id="sovrn-commerce" strategy="afterInteractive">
          {`
            var vglnk = {key: '48c740e6ae1728a98d53c45ca6f3f0b9'};
            (function(d, t) {
              var s = d.createElement(t);
              s.type = 'text/javascript';
              s.async = true;
              s.src = 'https://cdn.viglink.com/api/vglnk.js';
              var r = d.getElementsByTagName(t)[0];
              r.parentNode.insertBefore(s, r);
            }(document, 'script'));
          `}
        </Script>
      </body>
    </html>
  );
}
