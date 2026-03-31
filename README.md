# wilson

A premium YTS Movie Downloader mobile application built with React Native and Expo. Browse, search, and download movies via magnet links from the YTS API.

## Features

- **Home Screen**: Browse latest movies from YTS with pull-to-refresh and infinite scroll
- **Advanced Search**: 3-filter system (Genre, Rating, Sort) with animated layout transitions
- **Animated Search UI**: Search bar smoothly transitions from centered idle state to top results view
- **Movie Details**: Full movie info with backdrop blur, synopsis, genres, and torrent selection
- **Magnet Link Integration**: Open torrents directly in external torrent apps
- **Robust YTS Mirror Fallback**: Automatic failover through multiple YTS proxies
- **Dark Premium UI**: Letterboxd-inspired color palette with elegant typography

## Tech Stack

| Library | Version | Purpose |
|---------|---------|---------|
| React | 19.1.0 | UI framework |
| React Native | 0.81.5 | Mobile app framework |
| Expo | ~54.0.33 | Development platform |
| TypeScript | ~5.9.2 | Type safety |
| @react-navigation/native | ^7.0.14 | Navigation core |
| @react-navigation/bottom-tabs | ^7.2.0 | Tab navigator |
| @react-navigation/native-stack | ^7.2.0 | Stack navigator |
| @expo/vector-icons | ^15.0.3 | Icon library |
| expo-image | ~3.0.11 | Optimized image rendering |
| expo-blur | ~15.0.8 | Blur effects |
| expo-linear-gradient | ~15.0.8 | Gradient backgrounds |
| react-native-safe-area-context | ~5.6.0 | Safe area handling |

## Project Structure

```
/home/ihab/wilson/
├── App.tsx                    # Root app component with navigation
├── index.ts                   # Entry point
├── package.json               # Dependencies
├── app.json                   # Expo configuration
│
├── screens/                   # Screen components
│   ├── MovieScreen.tsx        # Home - movie grid with sort
│   ├── SearchScreen.tsx       # Search with 3-filter system
│   ├── DetailsScreen.tsx      # Movie details with backdrop
│   ├── MainTabsScreen.tsx     # Bottom tab navigator
│   └── DownloadsScreen.tsx    # Download history placeholder
│
├── components/                # UI components
│   ├── PosterTile.tsx         # Movie poster grid item
│   ├── FeaturedRow.tsx        # Horizontal scroll row
│   ├── MovieDetails.tsx       # Movie details content
│   ├── WorthItMeter.tsx       # Rating display
│   ├── WorthItSlider.tsx      # Rating slider
│   ├── BrowseLibrary.tsx      # Movie grid component
│   └── ComingSoonPlaceholder.tsx # Placeholder
│
├── services/                  # API layer
│   └── ytsService.ts          # YTS API with mirror fallback
│
├── navigation/                # Navigation types
│   └── types.ts               # TypeScript definitions
│
├── types/                     # Type definitions
│   └── media.ts               # MediaItem type
│
├── theme/                     # Styling
│   └── colors.ts              # Color palette
│
├── utils/                     # Utilities
│   ├── ratings.ts             # Rating persistence
│   └── downloads.ts           # Download tracking
│
└── assets/                    # Static assets
    └── icon.png               # App icon
```

## The 3-Filter Search System

The Search screen features a streamlined 3-filter layout:

```
┌─────────────────────────────────────┐
│  🔍 Search movies...                │
├──────────┬──────────┬───────────────┤
│ GENRE    │ RATING   │ SORT          │
│ All    ▼ │ All    ▼ │ Downloads   ▼ │
└──────────┴──────────┴───────────────┘
```

- **Genre**: All, Action, Adventure, Animation, Comedy, Crime, Documentary, Drama, Fantasy, Horror, Mystery, Romance, Sci-Fi, Thriller
- **Rating**: All, 9+, 8+, 7+, 6+, 5+
- **Sort**: Latest, Downloads, Rating, Title, Year

### Auto-Search Behavior

- Typing in the search bar triggers debounced search (500ms)
- Changing any filter instantly triggers search (300ms)
- Results appear without pressing a submit button

### Animated Layout States

**Idle State** (empty query + default filters):
- Search bar and 3 filters centered vertically on screen
- No results displayed
- Clean, minimal UI

**Active State** (query entered or filter changed):
- LayoutAnimation transitions search bar to top
- FlatList appears with movie grid
- Proper bottom padding prevents cutoff by navigation tabs

## YTS Mirror Fallback System

The app uses a bulletproof multi-mirror fallback system for ISP resilience:

```typescript
const YTS_MIRRORS = [
  'https://yts.mx',
  'https://yts.rs',
  'https://yts.do',
  'https://yts.ag',
  'https://yts.lt',
  'https://yts.pm',
  'https://yts.torrentbay.to',
];
```

### How It Works

1. Request initiated with browser-like headers (User-Agent, Referer, etc.)
2. 15-second timeout per mirror attempt
3. On HTTP error (523, 403, 502, 503, 520, 429) → try next mirror
4. On Cloudflare HTML response → try next mirror
5. On network timeout → try next mirror
6. Returns empty results only if all mirrors fail

### Rating Parameter Formatting

The Rating filter (e.g., "9+") strips the "+" before API calls:
- UI displays: "9+"
- API receives: `minimum_rating=9`

## Color Palette

```typescript
const colors = {
  background: '#14181c',    // Dark background
  surface: '#2c3440',       // Card/surface
  surfaceMuted: '#232a31',  // Disabled state
  accent: '#00e054',        // Primary green
  accentMuted: 'rgba(0, 224, 84, 0.35)',
  textPrimary: '#f4fcf7',   // Primary text
  textSecondary: '#9ab0c0', // Secondary text
  textMuted: '#678',        // Muted text
  border: '#3d4754',        // Borders
};
```

## Scripts

```bash
npm start        # Start Expo dev server
npm run android  # Start with Android
npm run ios      # Start with iOS
npm run web      # Start web version
```

## Environment

- Node.js: v20+ recommended
- Expo CLI: Latest
- TypeScript: Strict mode enabled

## Notes

- All legacy code (anime, episodes, TMDB) has been purged
- User ratings stored in AsyncStorage under `@worth_it_ratings`
- Download history stored under `@movie_downloads`
- BrowseLibrary.tsx exists but is not currently used (MovieScreen uses direct FlatList)
