# STC v2 — Design System

## Brand
- **App Name:** STC v2
- **Tagline:** Secure. Fast. Private.
- **Vibe:** Dark, futuristic, premium VPN

## Color Palette
```
Background Primary:   #080D1A  (near-black navy)
Background Secondary: #0D1526  (dark navy card)
Background Tertiary:  #111D35  (lighter navy surface)
Neon Cyan:            #00E5FF  (primary accent)
Neon Blue:            #2979FF  (secondary accent)
Neon Green:           #00E676  (connected/success)
Neon Red:             #FF1744  (disconnect/error)
Neon Orange:          #FF6D00  (warning/kill switch)
Text Primary:         #F0F4FF
Text Secondary:       #7B8DB0
Border:               #1A2744
```

## Typography
- **Font:** Poppins (Google Fonts)
- Display: Poppins 700/800
- Body: Poppins 400
- Mono (stats): JetBrains Mono

## UI Components
- **Cards:** Dark navy bg (#0D1526), 1px border with #1A2744, 12-16px radius
- **Buttons:** Neon cyan gradient fill, or outlined ghost style
- **Glow effects:** box-shadow with neon cyan/blue at 0.3-0.5 opacity
- **Status indicators:** Pulsing dot (green=connected, red=disconnected, yellow=connecting)
- **Connect button:** Large circular button, glowing ring animation when connected
- **Progress bars:** Gradient fill cyan→blue

## Spacing
- Base unit: 4px
- Card padding: 16-24px
- Section gaps: 24-32px

## Icons
- Mobile: phosphor-react-native (duotone)
- Web: lucide-react

## Animation
- Connect: pulse ring expand 2s infinite
- Status dots: opacity pulse
- Page transitions: fade + slight slide up
- Stats: number count-up

## Layout
- Mobile: bottom tab navigator (Home, Servers, Map, Stats, Settings)
- Web Admin: left sidebar navigation
- Dark mode only

## Mobile Theme
- Status bar: dark content on dark bg
- Tab bar: #0D1526 bg, neon cyan active icon
- Headers: transparent with neon title

## Admin Web Theme
- Sidebar: #0D1526 fixed left, 260px
- Main content: #080D1A bg
- Table rows: alternating #0D1526/#111D35
