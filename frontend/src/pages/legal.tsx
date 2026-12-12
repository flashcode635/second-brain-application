import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

const contactEmail = "privacy@secondbrain.example";

export default function LegalPage() {
    const { hash } = useLocation();

    useEffect(() => {
        if (hash === "#privacy" || hash === "#terms") {
            document.getElementById(hash.slice(1))?.scrollIntoView();
        }
    }, [hash]);

    return (
        <main className="min-h-screen bg-page px-5 py-10 text-text-primary sm:px-8 sm:py-16">
            <div className="mx-auto max-w-3xl">
                <Link to="/" className="text-sm font-semibold underline underline-offset-4">
                    ← Second Brain home
                </Link>
                <h1 className="mt-8 font-heading text-4xl font-bold sm:text-5xl">Privacy Policy and Terms of Service</h1>
                <p className="mt-4 text-sm">Last updated 8 December 2026</p>
                <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold underline underline-offset-4">
                    <a href="#privacy">Privacy Policy</a>
                    <a href="#terms">Terms of Service</a>
                </nav>

                <section aria-labelledby="privacy" className="mt-10 space-y-4 border-t border-current/15 pt-8 leading-relaxed">
                    <h2 id="privacy" className="scroll-mt-6 font-heading text-3xl font-bold">Privacy Policy</h2>
                    <p>Second Brain is a project based in India that lets you save, organize, and share links.</p>
                    <h3 className="font-semibold">What we collect and use</h3>
                    <ul className="list-disc space-y-2 pl-6">
                        <li>We use your account details, including your username and email address, to create and manage your account. If you use Google sign-in, we receive account information from Google, such as your name and email address.</li>
                        <li>We store the links, titles, descriptions, tags, and preferences you save so you can use them in your dashboard.</li>
                        <li>We use session cookies to keep you signed in and support the sign-in process.</li>
                    </ul>
                    <h3 className="font-semibold">Shared links and third-party content</h3>
                    <p>Anyone with your shared brain link can view the content it exposes. You can turn off sharing to disable that link. People may have already copied content while the link was active.</p>
                    <p>When a third-party embed loads, its provider may receive information such as your IP address and may use its own cookies. Google sign-in and embedded services are subject to their providers’ privacy policies.</p>
                    <h3 className="font-semibold">Your choices and requests</h3>
                    <p>You can update account details in Settings and remove saved items from your dashboard. For questions or requests about access, correction, account deletion, or privacy complaints, use the project contact below.</p>
                </section>

                <section aria-labelledby="terms" className="mt-10 space-y-4 border-t border-current/15 pt-8 leading-relaxed">
                    <h2 id="terms" className="scroll-mt-6 font-heading text-3xl font-bold">Terms of Service</h2>
                    <h3 className="font-semibold">Using Second Brain</h3>
                    <p>Keep your account credentials secure. Use the service lawfully and respect other people’s privacy and intellectual property. Attempts to access others’ accounts, distribute malware, or disrupt the service are prohibited.</p>
                    <h3 className="font-semibold">Your content</h3>
                    <p>You retain the rights you have in your content. You give Second Brain permission to store and display it to provide the service, including displaying it to people with the link when you enable sharing. Save and share only what you have permission to use.</p>
                    <h3 className="font-semibold">Service availability and governing law</h3>
                    <p>Features and third-party embeds may change or become unavailable. Second Brain may restrict access in response to misuse. Indian law governs these terms, subject to any mandatory rights that apply to you.</p>
                </section>

                <section aria-labelledby="legal-contact" className="mt-10 space-y-3 border-t border-current/15 pt-8">
                    <h2 id="legal-contact" className="font-heading text-2xl font-bold">Contact</h2>
                    <p>Second Brain, India</p>
                    <p>{contactEmail} (placeholder)</p>
                </section>
            </div>
        </main>
    );
}
