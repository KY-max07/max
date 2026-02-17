
import "./globals.css";
import { doto, serif } from "./fonts";


export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${doto.variable} ${serif.variable} font-doto font-serif`}>
        {children}
      </body>
    </html>
  );
}
