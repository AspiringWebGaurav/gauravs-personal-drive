import { Geist, Geist_Mono, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./gpd-console.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { BurnControlProvider } from "@/components/providers/BurnControlProvider";
import { NotificationProvider } from "@/components/providers/NotificationProvider";
import { PWAProvider } from "@/components/providers/PWAProvider";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  AUTHOR_NAME,
  AUTHOR_URL,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_PATH,
  OG_IMAGE_WIDTH,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_LOCALE,
  SITE_NAME,
  SITE_TITLE_DEFAULT,
  SITE_TITLE_TEMPLATE,
  SITE_URL,
} from "@/constants/seo";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE_DEFAULT,
    template: SITE_TITLE_TEMPLATE,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  authors: [{ name: AUTHOR_NAME, url: AUTHOR_URL }],
  creator: AUTHOR_NAME,
  publisher: AUTHOR_NAME,
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Gaurav Drive",
  },
  formatDetection: {
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/icon.svg?v=2", type: "image/svg+xml" },
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/icon-32x32.png?v=2", sizes: "32x32", type: "image/png" },
      { url: "/icon-192x192.png?v=2", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: "/apple-touch-icon.png?v=2",
  },
  openGraph: {
    type: "website",
    locale: SITE_LOCALE,
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE_DEFAULT,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE_PATH,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE_DEFAULT,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE_PATH],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0d" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('app-theme');
                if (theme === 'dark') {
                  document.documentElement.dataset.theme = 'dark';
                  document.documentElement.classList.add('dark');
                } else if (theme === 'light') {
                  document.documentElement.dataset.theme = 'light';
                  document.documentElement.classList.remove('dark');
                } else if (theme === 'paper') {
                  document.documentElement.dataset.theme = 'paper';
                  document.documentElement.classList.remove('dark');
                } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
                  document.documentElement.dataset.theme = 'dark';
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.dataset.theme = 'paper';
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}

              try {
                var path = window.location.pathname;
                var otpPending = !!localStorage.getItem('gpd_otp_pending');
                var hasAuthHint = !otpPending && localStorage.getItem('gpd_auth_hint') === '1';
                document.documentElement.dataset.authHint = hasAuthHint ? '1' : '0';
                document.documentElement.dataset.otpPending = otpPending ? '1' : '0';
                if (path === '/' && hasAuthHint) {
                  window.location.replace('/dashboard');
                } else if ((path.startsWith('/dashboard') || path.startsWith('/settings')) && !hasAuthHint) {
                  window.location.replace(otpPending ? '/login' : '/');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${jetbrainsMono.variable} font-sans antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NotificationProvider>
            <PWAProvider>
              <AuthProvider>
                <BurnControlProvider>
                  <div className="relative flex min-h-screen flex-col">
                    <main className="flex-1">{children}</main>
                  </div>
                  <ToastContainer
                    position="bottom-right"
                    autoClose={3500}
                    hideProgressBar={false}
                    newestOnTop
                    closeOnClick
                    pauseOnFocusLoss
                    draggable
                    pauseOnHover
                    theme="colored"
                  />
                </BurnControlProvider>
              </AuthProvider>
            </PWAProvider>
          </NotificationProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
