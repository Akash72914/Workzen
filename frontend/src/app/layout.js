import "./globals.css";

import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { AuthProvider } from "@/context/AuthContext";

export const metadata = {
    title: { default: "Workzen | Project management", template: "%s | Workzen" },
    description: "A calmer way to move your team’s work forward.",
};

const themeBootstrap = `
  try {
    var savedTheme = localStorage.getItem("workzen-theme");
    // Until someone uses the switch, start with the theme of their device.
    document.documentElement.dataset.theme = savedTheme === "light" || savedTheme === "dark"
      ? savedTheme
      : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch (error) {
    document.documentElement.dataset.theme = "light";
  }
  try {
    // Earlier versions kept demo projects and tasks in the browser.
    localStorage.removeItem("workzen-projects");
    localStorage.removeItem("workzen-tasks");
  } catch (error) {
    // Storage is blocked, so there is nothing to remove.
  }
`;

export default function RootLayout({ children }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
            </head>
            <body>
                <ThemeProvider>
                    <ToastProvider>
                        <AuthProvider>{children}</AuthProvider>
                    </ToastProvider>
                </ThemeProvider>
            </body>
        </html>
    );
}
