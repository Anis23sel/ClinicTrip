import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-card text-card-foreground mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand Info */}
          <div className="space-y-3 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-10 w-10 text-[#C8104E]"
                aria-hidden="true"
              >
                {/* Upper heart */}
                <path d="M4.2 12.6C2.8 10.6 3 7.6 5.2 5.8c2-1.6 4.9-1.2 6.8 1 1.9-2.2 4.8-2.6 6.8-1 2.2 1.8 2.4 4.8 1 6.8" />
                {/* Lower V with subtle gaps */}
                <path d="M6.4 15.2 12 20.5l5.6-5.3" />
                {/* Center plus */}
                <path d="M12 9.5v5" />
                <path d="M9.5 12h5" />
              </svg>
              <span className="text-2xl font-bold tracking-widest text-primary">CLINIC TRIP</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Medical tourism made simple - compare clinics, book procedures, and travel with confidence.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-semibold text-sm mb-3 text-foreground">Quick Links</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="hover:text-primary transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-primary transition-colors">
                  Search Clinics
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-primary transition-colors">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-semibold text-sm mb-3 text-foreground">Support</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/faq" className="hover:text-primary transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-primary transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold text-sm mb-3 text-foreground">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/privacy" className="hover:text-primary transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-primary transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="border-t border-border mt-8 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Clinic Trip. All rights reserved.</p>
          <p className="mt-2 sm:mt-0">Trusted Medical Tourism Partner</p>
        </div>
      </div>
    </footer>
  );
}