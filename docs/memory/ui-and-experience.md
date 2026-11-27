# UI and app experience rules

Apply these owner requirements to every screen and flow in PersonalFinance.

- Use iOS-inspired interaction and visual hierarchy. Use large titles, inset groups, familiar sheets, clear primary actions and smooth feedback from the shared component library. Respect the platform back gesture, safe areas and reduced motion. [Design system](../design-system.md)
- Use Twitter-inspired monochrome light and dark themes. Dark is the default, with near-black and graphite surfaces and soft white text. Use pale and white surfaces with dark text in light mode. Keep controls neutral and reserve semantic color for meaningful status. [Theme decision](../decisions.md#d-033--ios-inspired-interface-dark-by-default-2026-11-26)
- Make frequent tasks easy to find and quick to finish. Use clear labels, useful defaults, accessible touch targets and consistent navigation. Preserve readable amounts and text at large font sizes and in right-to-left locales. [Product](../product.md) · [Accessibility conventions](../conventions.md#accessibility-in-code)
- Hold the experience to the standard of an enterprise finance app. Preserve drafts across interruptions, prevent duplicate and partial writes, and give recoverable errors a clear next action. Verify normal flows and recovery paths on the Android emulator or reference device, with the test coverage and evidence required by the feature. [Verification](../verification.md)
