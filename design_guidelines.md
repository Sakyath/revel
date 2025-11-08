# Design Guidelines: Revel Social Media Platform

## Design Approach

**Selected Framework:** Reference-Based (Instagram + Twitter + Linear Typography)  
**Rationale:** Social media thrives on visual engagement, emotional connection, and delightful interactions. Drawing from Instagram's visual-first cards, Twitter's conversation threading, and Linear's refined typography creates a contemporary, premium social experience.

**Core Principles:**
- Content-first: User posts and images dominate the interface
- Fluid engagement: Frictionless interactions (like, comment, share)
- Visual hierarchy through imagery and whitespace
- Mobile-optimized touch targets and gestures

## Typography System

**Font Family:** Inter (Google Fonts CDN)

**Hierarchy:**
- Usernames: text-sm font-semibold (14px)
- Post Text: text-base font-normal leading-relaxed (16px)
- Engagement Stats: text-xs font-medium (12px)
- Comments: text-sm font-normal (14px)
- Timestamps: text-xs opacity-60 (12px)
- Profile Bio: text-sm leading-relaxed (14px)
- Section Headers: text-lg font-bold (18px)

## Layout System

**Spacing Primitives:** Tailwind units of 2, 3, 4, and 6
- Post cards: p-4
- Component gaps: gap-3, gap-4
- Section spacing: space-y-4, space-y-6
- Screen padding: px-4 (mobile), px-6 (desktop)

**Grid Structure:**
- Mobile: Single column, full-width posts
- Desktop: 3-column (sidebar + feed + suggestions), max-w-6xl centered
- Stories: Horizontal scroll carousel

## Core Components

### Navigation

**Mobile Bottom Bar:** Fixed bottom navigation with 5 tabs
- Home (feed icon)
- Explore (compass icon)
- Create Post (plus icon, elevated circular button)
- Notifications (bell icon with badge)
- Profile (avatar thumbnail)
- Height: h-16, icons 24px, active state with indicator

**Desktop Top Bar:** Fixed header h-14
- Logo left, search center (max-w-md), icons right (create, notifications, messages, profile dropdown)

### Feed Structure

**Post Card:** White card with rounded-xl, subtle shadow
- Header: Avatar (40px) + username + timestamp + menu (3-dot)
- Media: Full-width image/video with 4:5 or 1:1 aspect ratio
- Actions Bar: Heart, comment, share, bookmark icons (24px, space-x-4)
- Engagement Count: "1.2K likes" + top comment preview
- Full caption with "Read more" truncation after 3 lines
- Comment input field at bottom

**Story Ring:** Gradient border around avatar (56px)
- Horizontal scroll at top of feed
- "Your story" with plus icon first
- User avatars with gradient rings

### Profile Layout

**Profile Header:**
- Cover image (aspect-ratio-[3/1], max-h-64)
- Avatar overlapping cover (-mt-12, 120px, ring-4)
- Username + verification badge
- Bio text (max 150 chars)
- Stats row: Posts, Followers, Following (inline, font-semibold)
- Action buttons: Follow/Message/More
- Story highlights carousel below

**Profile Grid:** 3-column masonry grid for posts (gap-1 on mobile, gap-2 on desktop)

### Chat/Messaging

**Message List:** Full-height container
- Search bar at top
- User rows with avatar (48px) + name + last message preview + timestamp
- Unread indicator dot
- Online status ring on avatar

**Chat Thread:**
- Sticky header with back button + user info
- Message bubbles with tail, max-w-xs
- Timestamp on hover/long-press
- Input bar at bottom with emoji picker, attachment, send icons

### Explore Feed

**Masonry Grid:** Responsive column count (2 mobile, 3 tablet, 4 desktop)
- Image cards with hover overlay showing likes/comments
- Trending hashtags bar at top
- Category chips (horizontal scroll)

### Notifications

**Activity Feed:** Grouped by time (Today, This Week)
- Avatar (40px) + action text + thumbnail (if applicable)
- Follow requests section at top
- Like/comment/follow actions with inline respond buttons

### Create Post Flow

**Modal/Full-Screen:**
- Image upload zone (drag-drop or browse)
- Caption textarea with hashtag/mention autocomplete
- Location tag input
- Advanced options: Alt text, hide like count, disable comments
- Share button (primary, top-right)

## Buttons & Actions

**Primary CTA:** Solid background, font-semibold, rounded-lg, px-6 py-2.5
**Follow Button:** Outlined when not following, solid when following
**Icon Buttons:** p-2, rounded-full, hover background
**Floating Action:** Circular, shadow-lg, fixed bottom-right on desktop

## Icons

**Library:** Heroicons outline (CDN)
- Heart (outline/solid for like state)
- ChatBubble, PaperAirplane, Bookmark
- 20px standard, 24px for primary actions

## Images

**Hero Images:** User-generated content throughout
- Profile covers: Landscape photos, 3:1 ratio
- Post media: Square or portrait, high-quality imagery
- Story content: Vertical 9:16 format
- Avatar images: Square, various sizes (40px, 56px, 120px)

**Buttons on Images:** Blurred background (backdrop-blur-md with semi-transparent bg) for profile action buttons overlaying cover photos

## Animations

**Micro-interactions:**
- Like animation: Heart icon scale bounce (200ms)
- Story ring: Subtle pulse on new content
- Pull-to-refresh: Gentle bounce
- Image loading: Skeleton shimmer
- Page transitions: Slide animations (300ms ease-out)

## Responsive Behavior

**Mobile (<768px):** Bottom nav, single-column feed, full-width posts, simplified profile header
**Tablet (768-1024px):** Side nav option, 2-column explore grid
**Desktop (1024px+):** 3-column layout (240px sidebar + feed + 320px suggestions panel), hover states, keyboard shortcuts

## Page-Specific Layouts

**Home Feed:** Stories → Posts infinite scroll → Load more indicator
**Profile:** Header → Highlights → Tab navigation (Grid/Tagged/Saved) → Post grid
**Explore:** Search + Trending → Category filters → Masonry grid
**Messages:** Conversation list + active thread (split-screen on desktop)
**Notifications:** Grouped activity list with inline actions