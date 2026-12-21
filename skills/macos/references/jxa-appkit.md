# JXA and AppKit (`osascript -l JavaScript`)

These quirks apply when you automate AppKit from JXA.

- Assigning `nsColor.CGColor` to any `CALayer` property hangs `osascript` indefinitely with no error. Use `NSBox` with `boxType = NSBoxCustom` and pass `NSColor` directly to `fillColor`, `borderColor`, and `cornerRadius`.
- Exceptions thrown inside `ObjC.registerSubclass` methods are silently swallowed. Wrap each callback in `try` and `catch`, and log the error explicitly.
- `NSUInteger` getters such as `NSData.length` return strings in JXA. Cast them with `Number(x)` before you compare values.
- `NSAttributedString.alloc.initWithStringAttributes` is undefined in JXA. Use `$(text).sizeWithAttributes` and `drawAtPointWithAttributes` instead.
- To build a non-focus-stealing overlay, combine `NSApplicationActivationPolicyAccessory` with a borderless `NSPanel`, `NSWindowStyleMaskNonactivatingPanel`, `hidesOnDeactivate = false`, and `orderFrontRegardless`.
- For `NSGlassEffectView` on macOS 26 and later, style enum constants are not bridged. Use `0` for Regular and `1` for Clear. Offscreen snapshots render the view black, and `NSBox` borders animated with `animator.alphaValue` over it may not appear. Draw the border into an `NSImage` inside an `NSImageView` instead.
- Subviews placed inside a custom `NSBox` render offset. Draw centered glyph-in-circle icons into an `NSImage` using `lockFocus` and `NSBezierPath`, then display the image in an `NSImageView`.
- For offscreen view checks, render with `bitmapImageRepForCachingDisplayInRect`. Vibrancy and `NSGlassEffectView` render black offscreen.
