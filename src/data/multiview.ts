// The Multiview case study. Its images are in public/work/multiview/.
import type { CaseStudy, Figure } from "./caseStudies";

const fig = (
  src: string,
  width: number,
  height: number,
  alt: string,
  caption?: string
): Figure => ({ src: `/work/${src}.jpg`, width, height, alt, caption });

export const multiview: CaseStudy = {
  title: "Multiview",
  summary:
    "Multiview lets YouTube and YouTube TV viewers watch several live streams on one screen. I led the product and design direction from the MVP launch through the builder redesign.",
  facts: [
    { label: "Team", value: "YouTube TV" },
    { label: "Role", value: "Design lead" },
    { label: "Platforms", value: "TV, mobile, tablet" },
    { label: "Launched", value: "2023 (MVP), 2024 (Builder v1), 2026 (Builder v2)" },
  ],
  blocks: [
    { type: "heading", text: "👀 tl;dr", boxed: 1 },
    {
      type: "terms",
      items: [
        {
          term: "The problem",
          text: "Sports fans were already rigging up several screens to watch more than one game at a time. YouTube TV had just landed NFL Sunday Ticket, and multiview was one of our most requested features.",
        },
        {
          term: "My role",
          text: "Design lead from the first MVP through two redesigns of the builder, working with product, engineering, research and writing across both YouTube TV and YouTube.",
        },
        {
          term: "The calls that shaped it",
          text: [
            "1. Ship to **every TV device**, not just the premium ones, and accept the content limits that came with that.",
            "2. Keep the two core journeys, **switching audio and going full screen**, effortless, even as the feature grew.",
            "3. Trade the builder's instant feedback for **full choice of content**, then design the feedback back in.",
          ],
        },
        {
          term: "The outcome",
          text: "Three launches in three years. A **significant, double-digit share of watch time** by the end of 2023 that held over time, and a builder that grew from roughly 2,400 premade combinations to **well into the millions**.",
        },
      ],
    },
    {
      type: "tv",
      screen: {
        src: "/work/multiview/coachella-poster.jpg",
        width: 1024,
        height: 576,
        alt: "Multiview on a TV: four live Coachella streams in a grid, with one focused. A remote presses right to move the focus to Charli XCX, OK to take her full screen, back, then left to return to Lady Gaga",
      },
      video: "/work/multiview/coachella.mp4",
      remote: {
        thumb: [[0, "off"], [0.4, "rt"], [0.75, "rt"], [1.1, "ok"], [2.1, "ok"], [2.55, "bk"], [3.05, "bk"], [3.7, "lt"], [4.35, "lt"], [4.8, "off"]],
        presses: [["rt", 0.45, 0.65], ["ok", 1.2, 1.42], ["bk", 2.7, 2.92], ["lt", 3.85, 4.05]],
      },
    },
    { type: "heading", text: "🏈 Context", noSubLinks: true },
    { type: "subheading", text: "Externally: NFL Sunday Ticket" },
    {
      type: "p",
      text: "In 2023, YouTube TV went live with exclusive rights to [NFL Sunday Ticket](https://blog.youtube/news-and-events/nfl-sunday-ticket-youtube-tv-primetime-channels/). With such a high profile content deal, there was **strong user need** for sports-forward features, and one of the **most requested** was the ability to watch multiple games at once. From prior research, we already knew that fans were watching in 'multiview' with makeshift setups such as [[multiple TVs, or a combination of devices|/work/multiview/multi-device-setup.webp|Source: Reddit, u/ElBurritoNinja (r/pcmasterrace)]] like a TV, monitor, tablet, and phone side by side.",
    },
    {
      type: "p",
      text: "For sports fans, being on top of all the action matters for keeping up with the season, for fantasy leagues, and for their favorite team.",
    },
    {
      type: "p",
      text: "Beyond the NFL, multiview could benefit tentpole events such as Coachella, tournaments such as the Olympics or World Cup, and daily habits like watching the news across different networks.",
    },
    { type: "subheading", text: "Internally: system convergence" },
    {
      type: "p",
      text: "Behind the scenes, YouTube TV and YouTube were converging their separate design systems as live TV and paid subscriptions came to the main YouTube platform. YouTube TV had been deliberately designed differently from YouTube, to emphasize that it was a separate product. Over time it began to ***influence*** **YouTube's design system**, and multiview was the **first case study at the company** in closing that gap.",
    },
    {
      type: "p",
      text: "Multiview required close collaboration across both teams, spanning design, research, writing, product, engineering, marketing and legal.",
    },
    {
      type: "figure",
      bare: true,
      figure: {
        src: "/work/multiview/collaboration.png",
        width: 1600,
        height: 825,
        alt: "Diagram of the cross-company collaboration: writing, research, UX, product and me at the centre, with engineering, marketing and legal on the right",
      },
    },
    { type: "heading", text: "🎯 Goals" },
    {
      type: "columns",
      items: [
        {
          title: "Retention",
          text: "Drive watch time with an improved, differentiated experience.",
        },
        {
          title: "Engagement",
          text: "Build and deliver a best-in-class sports-watching, and ultimately TV watching experience.",
          note: "initial target audience:\nhardcore sports fans",
        },
        {
          title: "Acquisition",
          text: "Create an experience with the distribution and quality to be a compelling acquisition driver.",
          note: "future audience:\nall TV viewers",
        },
      ],
    },
    { type: "heading", text: "🗺️ Strategy", boxed: true, noSubLinks: true },
    { type: "subheading", text: "Three launches" },
    {
      type: "p",
      text: "The north star from day one was **true customization**: any viewer, on any TV device, watching any combination of live content. The engineering to make that affordable was a couple of years out. Rather than wait for it, we sequenced the work so that each launch was valuable on its own and set up the next one.",
    },
    {
      type: "columns",
      divider: true,
      items: [
        {
          title: "MVP (2023)",
          text: "Premade multiviews of the most popular games.",
          note: "Proves the demand, on every TV device.",
        },
        {
          title: "Builder v1 (2024)",
          text: "Viewers pick their games from the premade set.",
          note: "Gives viewers control within the same limits, and establishes a builder that can scale up.",
        },
        {
          title: "Builder v2 (2026)",
          text: "Viewers build from any live channel.",
          note: "True customization, once the server could afford it.",
        },
      ],
    },
    { type: "subheading", text: "Principles" },
    {
      type: "p",
      text: "Three principles held across all three launches, and they settled most of the debates along the way:",
    },
    {
      type: "columns",
      divider: true,
      items: [
        {
          title: "Everyone gets it",
          text: "Multiview has to work on every TV device, not only the expensive ones.",
        },
        {
          title: "Core journeys first",
          text: "Switching audio and going full screen always stay easy to reach, whatever else gets added.",
        },
        {
          title: "Get out of the way",
          text: "Every inch and every second of the game is precious to a sports fan, so the UI stays off the video.",
        },
      ],
    },

    { type: "heading", text: "🚀 MVP: launched (2023)", short: "🚀 MVP (2023)" },
    {
      type: "p",
      text: "The MVP launch went out with a limited set of pre-fabricated (**“prefab”**) multiviews. Viewers could not choose their games; the prefabs were built from a ranking of the most popular games. It launched on TV in March 2023 with March Madness, and on mobile in March 2024.",
    },
    { type: "subheading", text: "Interaction" },
    {
      type: "p",
      text: "The playback experience is designed to be as simple as possible, built around the 2 core journeys: switch audio (by moving the focus) and go full screen.",
    },
    {
      type: "tv",
      screen: {
        src: "/work/multiview/mvp-web-poster.jpg",
        width: 1024,
        height: 576,
        alt: "YouTube TV's home screen: a multiview tile of four games is opened with OK, the focus moves right to another game, and back returns to the home screen",
      },
      video: "/work/multiview/mvp-web.mp4",
      remote: {
        thumb: [[0.2, "off"], [0.9, "ok"], [3.6, "ok"], [3.9, "rt"], [5.3, "rt"], [5.9, "bk"], [6.4, "bk"], [6.8, "off"]],
        presses: [["ok", 1.0, 1.25], ["rt", 4.0, 4.2], ["bk", 6.05, 6.27]],
      },
    },
    { type: "subheading", text: "Limitations" },
    {
      type: "p",
      text: "The MVP was a very limited experience compared to what most users envisioned. We could only launch with the prefab matchups, and local channels were left out of them entirely.",
    },
    {
      type: "p",
      text: "Why?",
    },
    {
      type: "p",
      text: "We wanted **equitable delivery**, a core principle within YouTube. While other services only offer multiview on premium (expensive) devices such as Apple TV, **YouTube TV’s multiview works on every TV device**, be it a smart TV, a Roku, or a Fire stick.",
    },
    {
      type: "p",
      text: "How did we do that?",
    },
    {
      type: "p",
      text: "Magic! Or something close to it. Our incredible team of engineers designed a **server-side approach**. Instead of sending 4 separate streams and leaving the client to do the heavy lifting (which is why only more powerful platforms like Apple TV can do it), we **stitch the 4 videos on the server into a single video** and send only that. The UI, with its metadata and focus ring, is a layer on top, designed to perfectly match what's happening below it, creating the illusion of interacting with 4 videos, not 1.",
      
    },
    {
      type: "p",
      text: "*Cue Wizard of Oz music*",
    },
    {
      type: "figure",
      bare: true,
      zoom: true,
      figure: {
        src: "/work/multiview/mvp-pipeline.png",
        width: 2092,
        height: 800,
        alt: "Four video sources feed a compositor, which makes one 2 by 2 video; UStreamer then sends it to the end user's screen",
      },
    },
    {
      type: "split",
      left: [
        {
          type: "p",
          text: "The catch: it is **extremely expensive to run at scale.** The number of streams grows combinatorially with every source you add, and with the number of local stations in the US, prefabricating every combination was impossible. So we limited the content options.",
        },
      ],
      right: {
        src: "/work/multiview/combinatorial-growth.png",
        width: 544,
        height: 536,
        alt: "A chart with a red curve labelled combinatorial explosion shooting up, while exponential growth and linear growth stay low near the bottom",
      },
    },
    {
      type: "p",
      text: "**Designing for the lowest common denominator** was really frustrating to me as a designer who wanted to push for a truly best in class experience. Our version of multiview wasn’t that just yet, but I wholeheartedly believed in the vision, and was fully on board with serving it to everyone.",
    },
    { type: "subheading", text: "Impact & public reception" },
    {
      type: "p",
      text: "By the end of 2023, a **significant, double-digit share** (actual numbers occluded) **of watch time** was attributable to multiview, and that share ***held over time***. What was most interesting to me was that multiview itself was **shaping and changing TV watching behavior**: viewers used it to switch streams during commercials, or to **channel zap** between their favorite networks.",
    },
    {
      type: "links",
      items: [
        { text: "YouTube Blog", href: "https://blog.youtube/news-and-events/multiview-on-youtube-tv/" },
        { text: "SF Gate", href: "https://www.sfgate.com/streaming/article/youtube-tv-multiview-march-madness-17839370.php" },
        { text: "CNET", href: "https://www.cnet.com/tech/services-and-software/youtube-tv-bringing-multiview-to-live-tv-streaming/" },
      ],
    },
    {
      type: "scatter",
      width: 1532,
      height: 773,
      items: [
        { src: "/work/multiview/reception/ken.jpg", alt: "A viewer thanks YouTube TV for bringing multiview to the iPad app, with a screenshot of three games at once", x: 0, y: 120, w: 617, h: 472, radius: 10.4 },
        { src: "/work/multiview/reception/noah.jpg", alt: "A post saying multiview on YouTube TV might be the greatest advancement in human civilization", x: 100, y: 596, w: 916, h: 177, radius: 15.4 },
        { src: "/work/multiview/reception/parker.jpg", alt: "A post saying YouTube TV has multiview on mobile now, which is great for watching games at work", x: 620, y: 0, w: 912, h: 176, radius: 15.4 },
        { src: "/work/multiview/reception/nick.jpg", alt: "A post about multiview on an iPad being a game changer, with a photo of four games on a tablet", x: 575, y: 225, w: 487, h: 327, radius: 8.2 },
        { src: "/work/multiview/reception/paul.jpg", alt: "A post comparing March Madness home viewing setups over the years, thanking YouTube TV for multiview", x: 1030, y: 195, w: 458, h: 528, radius: 10.8 },
      ],
    },
    
    { type: "subheading", text: "Post-launch learnings" },
    {
      type: "p",
      text: "However celebrated the MVP launch was, we knew that it was only a taste of what multiview could become. In qualitative research, viewers told us resoundingly that they needed more control - and for good reason! They wanted to **control content**, picking the games or programs that matter most to them, and to **control the layout**, the sizing and positioning of the games on screen.",
    },
    { type: "heading", text: "☝️ The (pseudo) Builder v1: launched (2024)", short: "☝️ V1 (2024)" },
    {
      type: "p",
      text: "While the engineering team was busy launching the MVP, my (amazing) PM partner and I were already hard at work designing a **fast-follow multiview builder**.",
    },
        {
      type: "p",
      text: "We were still confined to the prefab set of multiviews. However, we came up with an experience that would **spoof a multiview builder**, letting the user 'choose' their games within that limited set, and that could eventually **scale up** to include more content.",
    },
    
        { type: "subheading", text: "Ideation" },
    {
      type: "columns",
      items: [
        {
          title: "Gather information",
          text: "Interview **domain experts** on sports and sports viewing for trends and opinions. Really learn about the **habits, behaviors, likes, and dislikes** a sports viewer has with all kinds of sports-related products and interfaces.",
        },
        {
          title: "Scan what's out there",
          text: "Run a **competitive analysis**. In this case, the most direct parallel is FuboTV's multiview experience, exclusive to the Apple TV. Others included DirecTV and Samsung TV's native multiview feature.",
        },
        {
          title: "Think outside the box",
          text: "Find parallels with similar, but non-TV experiences. [[CarPlay|/work/multiview/term-carplay.jpg]] is a good example of a limited-interaction UX. [[Video games|/work/multiview/term-video-games.jpg]] often rely on multiview interfaces, and [[video conferencing|/work/multiview/term-video-conferencing.jpg]] comes to mind for a high-complexity, multi-video experience.",
        },
      ],
    },
    { type: "subheading", text: "Iteration & research" },
    {
      type: "p",
      text: "As multiview grew, I had to design for more actions, both on a single video and on the multiview as a whole. I explored a version where each video had a **menu of actions** attached: go full screen (a priority journey), remove video, edit multiview, and settings. Changing audio stayed the same: the user just moved the focus to another video.",
    },
    {
      type: "tv",
      screen: {
        src: "/work/multiview/early-concept-poster.jpg",
        width: 1024,
        height: 576,
        alt: "An early concept on a TV: the focused game plays large with a row of actions beneath it (full screen, edit multiview, remove video, settings) and two smaller games to the side. A remote presses OK, the focus ring turns grey and the full screen button is focused; OK again takes it full screen. Back returns with the button still focused, and back again returns focus to the video",
      },
      video: "/work/multiview/early-concept.mp4",
      remote: {
        thumb: [[0, "off"], [0.45, "ok"], [2.8, "ok"], [3.6, "bk"], [5.55, "bk"], [5.95, "off"]],
        presses: [["ok", 0.65, 0.9], ["ok", 1.65, 1.9], ["bk", 4.15, 4.4], ["bk", 5.1, 5.35]],
      },
    },
    {
      type: "p",
      text: "What I like about this direction is that it surfaces every action a user can take, right off the bat, in a nice focused experience.",
    },
    {
      type: "p",
      text: "However, the cons outweighed the pros. First and foremost, the menu created a **roadbump** for going full screen and switching audio, which viewers use heavily. At worst, a user would have to traverse the whole menu, 4 clicks, to switch audio. It also **added cognitive load** to an already complex screen.",
    },
     {
      type: "p",
      text: "Secondly, the menu **doesn't scale well** when the screen is filled with 4 videos (shown below). Every inch and every second of the game is precious to the sports fan, so it’s better to **get out of their way**; overlaid on a 4-up multiview, the menu was **visual clutter.**",
    },
       {
      type: "p",
      text: "Lastly, there was **confusion around focus states**, between having a highlight around the video that's playing, and a focus state for a button in the menu.",
    },
    {
      type: "tv",
      screen: {
        src: "/work/multiview/early-concept-4up-poster.jpg",
        width: 1024,
        height: 576,
        alt: "The early concept with four games on a TV: the focused game shows a menu of actions, none focused. A remote presses right to slide the focus ring and menu to the top-right game; OK focuses its full screen button and turns the ring grey, OK again takes it full screen, back returns to the four games with the button still focused, then left slides the focus back to the first game, before the labels fade and it loops",
      },
      video: "/work/multiview/early-concept-4up.mp4",
      remote: {
        thumb: [[1.9, "off"], [2.5, "rt"], [3, "rt"], [3.75, "ok"], [5.3, "ok"], [7, "bk"], [7.7, "bk"], [8.05, "lt"], [8.7, "lt"], [9.3, "off"]],
        presses: [["rt", 2.65, 2.85], ["ok", 3.85, 4.1], ["ok", 4.8, 5.0], ["bk", 7.2, 7.4], ["lt", 8.15, 8.35]],
      },
    },
    { type: "subheading", text: "The Builder:v1 launch" },
    {
      type: "p",
      text: "After several rounds of **exploration and feedback**, and more importantly **conversations with engineers on feasibility and timeline**, it made the most sense to have a **single entry point** into an **‘editor/builder' experience** where the user makes all multiview-related updates, rather than a per-video approach.",
    },
    {
      type: "tv",
      screen: {
        src: "/work/multiview/builder-v1-edit-mode-poster.jpg",
        width: 1024,
        height: 576,
        alt: "The builder's single entry point on TV: the Multiview menu beside the live game. A remote presses OK on Build a multiview, then OK on Chargers at Vikings; a brief spinner, and back returns to full screen with both games playing and a Change multiview button below. Down focuses the button; OK reopens the menu with both games on the left, OK again opens the picker, and three presses of down reach Chargers at Vikings to remove it. A brief spinner, then back returns to the start",
      },
      video: "/work/multiview/builder-v1-edit-mode.mp4",
      caption: "From watching a single game, the user enters the Builder; choosing a game adds it to the screen instantly, and both streams play side by side. From watching the full-screen multiview, the user reopens the builder and removes a game, updating the screen immediately with their choice.",
      remote: {
        thumb: [[0.05, "off"], [0.4, "ok"], [3.55, "ok"], [5.85, "bk"], [6.5, "bk"], [7.75, "dn"], [8.4, "dn"], [9.05, "ok"], [11.2, "ok"], [11.45, "dn"], [13.2, "dn"], [13.4, "ok"], [13.95, "ok"], [15.25, "bk"], [15.8, "bk"], [16.2, "off"]],
        presses: [["ok", 0.6, 0.85], ["ok", 3.1, 3.35], ["bk", 6.0, 6.25], ["dn", 8.0, 8.25], ["ok", 9.2, 9.45], ["ok", 10.8, 11.05], ["dn", 11.6, 11.85], ["dn", 12.2, 12.45], ["dn", 12.8, 13.05], ["ok", 13.5, 13.75], ["bk", 15.4, 15.65]],
      },
    },
        { type: "subheading", text: "Public reception" },
        {
      type: "p",
      text: "After launching this **pseudo-builder,** a significant and growing portion of our users were watching in multiview. What I thought would be a niche power-user feature turned out to be popular, and it kept changing the way people watched live television.",
    },
    {
      type: "p",
      text: "Although getting to your desired multiview was slower and more 'work' (remote clicks) than choosing a prefab, our **viewers felt empowered and heard,** and the builder was hugely celebrated.",
    },
    {
      type: "p",
      text: "We even got some love from YouTube TV mega-fans, the [[Kelce brothers|youtube:atBvZlLgUTc]].",
    },
  {
      type: "links",
      items: [
        { text: "9to5Google", href: "https://9to5google.com/2024/01/30/youtube-tv-build-multiview/" },
        { text: "techradar", href: "https://www.techradar.com/computing/software/youtube-tv-scores-a-touchdown-with-custom-multiview-setups-and-a-way-to-monitor-fantasy-rosters" },
      ],
    },
      { type: "subheading", text: "Post-launch takeaways" },
{
      type: "p",
      text: "As expected, our users' biggest gripe was the limited content. Good thing we were already deep in planning and designing the next big multiview update - **true customization.**",
    },
    {
      type: "scatter",
      width: 1190,
      height: 403,
      items: [
        { src: "/work/multiview/reactions/generic.png", alt: "A viewer loves watching four football games at once and asks whether basketball, football and house hunters could all be in one multiview", x: 0, y: 0, w: 600, h: 172, radius: 16 },
        { src: "/work/multiview/reactions/alex.png", alt: "A post asking why they can't build a multiview with Louisville / Georgia Tech and Michigan / USC", x: 596, y: 20, w: 560, h: 130, radius: 16 },
        { src: "/work/multiview/reactions/brandon.png", alt: "A post saying 'if only we could pick what is in each view', asking to let the user pick the multiview", x: 28, y: 164, w: 560, h: 117, radius: 16 },
        { src: "/work/multiview/reactions/callie.png", alt: "A post asking if there's no multiview where they can hate watch Mizzou, Michigan, LSU and Notre Dame at once", x: 630, y: 142, w: 560, h: 130, radius: 16 },
        { src: "/work/multiview/reactions/seth.png", alt: "A post saying multiview is cool but wishing they could pick which games go in the boxes", x: 8, y: 273, w: 540, h: 130, radius: 16 },
        { src: "/work/multiview/reactions/chatty.png", alt: "A post complaining they can multiview the NFL games but can't add a WNBA game", x: 604, y: 264, w: 560, h: 130, radius: 16 },
      ],
    },
    { type: "heading", text: "✌️ The (true) Builder v2: launched (2026)", short: "✌️ V2 (2026)" },
    { type: "subheading", text: "Emerging needs" },
    {
      type: "p",
      text: "For true customization, we needed to make **all live content** available to watch in multiview.",
    },
    {
      type: "columns",
      items: [
        {
          title: "(More) Sports",
          text: "Sports fans seek the ability to add any game including intermixing leagues.",
           note: "“I don’t like the choices are preselected, I want to add any game across multiple sports. For example ... when MLB is ending and NFL is happening I want to ability to watch a baseball and a football game.“",
        },
        {
          title: "News",
          text: "News viewers seek control over picking specific networks.",
          note: "“Watching in Multiview for the election was great, to see how different networks were covering the election. The one thing I couldn’t figure out was how to change the 4 networks. I wanted to add CBS and ABC and CNN.”",
        },
        {
          title: "Entertainment",
          text: "And everything in between.",
          note: "Imagine: a family is channel hopping with multiview - there's a football game on, The Bachelor is premiering, and the kids want to watch Bluey.",
        },
      ],
    },
    { type: "subheading", text: "A technical advance" },
    {
      type: "p",
      text: "Since the earliest hours of the project, a team of engineers had been working on **server-side, true customization**. We knew it was a couple of years out, which is what made room for the MVP and then the pseudo-builder. Meanwhile, our engineers once again worked some kind of magic, and designed an elegant solution to the problem of [[computational load |/work/multiview/combinatorial-growth.png]].",
    },
     {
      type: "p",
      text: "It brought the cost of stitching multiviews together from **“impossibly expensive” to “completely reasonable”**: from roughly 2,400 options (the prefabs we already had) to well over a **million permutations**. And it remained a **server-side solution**, so multiview still reaches virtually any TV device.",
    },
    { type: "subheading", text: "A technical conflict" },
    {
      type: "p",
      text: "The new implementation came with a design challenge: we now had to **optimize for the fewest refreshes** (aka 'builds' of discrete multiviews). That was in direct conflict with the builder already out in the world, where every add or remove triggers an instant new multiview. It had been fast and snappy because that 'new' multiview already existed as a prefab, and nothing was actually 'building'.",
    },
    { type: "subheading", text: "One at a time" },
    {
      type: "p",
      text: "The existing 'one at a time' model was no longer tenable, unless we were okay with egregious latency (we were not!). I **pushed back** on this for a while, as an **advocate for our users**. 'One at a time' gave **instant feedback** and kept **cognitive load low**. It had tested well in lab studies against 'all at once' (where users make all their edits before watching the updated multiview), hence the design that launched, and it was already out in the world, shaping the habits of the many users enjoying the v1 builder. 'All at once' meant delayed feedback and more to keep track of, hadn't tested as well, and could rock the boat.",
    },
    {
      type: "p",
      text: "So I took two questions to product and engineering: **was there really no other way?** And **were we even solving the right problem?**",
    },
     {
      type: "p",
      text: "Those conversations changed my mind. What the research had shown was a preference for one interaction over another. What users had been asking for since the MVP was more choice and control, and that mattered far more. **The real north star was always to let users choose from any and all live airings**, and we had found out how to do it. It was now my job to go back to the drawing board for builder v2, and to design back in as much of that instant feedback as I could.",
    },
    { type: "subheading", text: "All at once" },
    {
      type: "p",
      text: "I explored a few directions for the 'all at once' model. Our UX engineer built these 2 concepts for testing on TVs in a lab setting.",
    },
    {
      type: "terms",
      // terms set like subheadings, but kept out of the chapter links
      headings: true,
      items: [
        {
          term: "Staging",
          text: [
            "First, the **'Staging'** concept: a 'staging' area beneath the playing video on the left, to provide some **immediate visual feedback**, leaning on the strengths of the 'one at a time' builder.", "When a user adds a program from the list on the right, its thumbnail is added to the staging area. To 'build' the new multiview, the user navigates to the video and confirms.",
            {
              type: "tv",
              screen: {
                src: "/work/multiview/staging-concept-poster.jpg",
                width: 1024,
                height: 576,
                alt: "The staging concept on TV: OK adds Broncos at Dolphins to the staging area under the video, left moves the focus to the video and its Watch new multiview button, and OK builds the multiview after a short loading screen",
              },
              video: "/work/multiview/staging-concept.mp4",
              caption: "Adding a program with the staging concept, then confirming to build and watch.",
              remote: {
                thumb: [[1.7, "off"], [2.0, "ok"], [3.8, "ok"], [4.3, "lt"], [5.1, "lt"], [6.7, "ok"], [7.5, "ok"], [8.0, "off"]],
                presses: [["ok", 2.3, 2.55], ["lt", 4.6, 4.85], ["ok", 7.0, 7.25]],
              },
            },
            "To remove an item, the user navigates to the staging area and removes the thumbnail from the strip, then confirms again to watch.",
            {
              type: "tv",
              screen: {
                src: "/work/multiview/staging-remove-poster.jpg",
                width: 1024,
                height: 576,
                alt: "Removing an item in the staging concept: left moves the focus to the video and its Watch multiview button, down moves it to the first item in the strip, right moves it to the second, and OK removes it from the strip and returns it to the top of the list. Up returns to the video, and OK builds the multiview after a short loading screen, with just the first game playing full screen",
              },
              video: "/work/multiview/staging-remove.mp4",
              caption: "Removing a program with the staging concept, then confirming to build and watch.",
              remote: {
                thumb: [[0.2, "off"], [0.6, "lt"], [1.5, "lt"], [2.5, "dn"], [3.1, "dn"], [3.75, "rt"], [4.4, "rt"], [4.95, "ok"], [5.6, "ok"], [6.45, "up"], [7.0, "up"], [7.85, "ok"], [8.5, "ok"], [9.0, "off"]],
                presses: [["lt", 1.1, 1.35], ["dn", 2.7, 2.95], ["rt", 3.9, 4.15], ["ok", 5.1, 5.35], ["up", 6.6, 6.85], ["ok", 8.0, 8.25]],
              },
            },
          ],
        },
        {
          term: "Inline",
          text: [
            "The second concept, **'Inline'**, functioned more like a checklist. Users found it very **efficient** to go down the line. There was no staging area; the only sign of a user's choices was whether a program was checked. Again, the user had to explicitly 'confirm' the new multiview to build and watch it.",
            {
              type: "tv",
              screen: {
                src: "/work/multiview/inline-concept-poster.jpg",
                width: 1024,
                height: 576,
                alt: "The inline concept on TV: with Weather Channel and Seahawks at 49ers checked and the first two games on the left, down moves through the list, OK checks The Office, down and OK check The Golden Bachelorette, left moves the focus to the video and its Watch new multiview button, and OK builds the multiview, which plays all four programs in a grid",
              },
              video: "/work/multiview/inline-concept.mp4",
              remote: {
                side: "left",
                thumb: [[0.2, "off"], [0.65, "dn"], [2.15, "dn"], [2.5, "ok"], [3.0, "ok"], [3.55, "dn"], [4.1, "dn"], [4.35, "ok"], [4.9, "ok"], [5.55, "lt"], [6.1, "lt"], [7.1, "ok"], [7.8, "ok"], [8.3, "off"]],
                presses: [["dn", 1.1, 1.35], ["dn", 1.9, 2.15], ["ok", 2.7, 2.95], ["dn", 3.7, 3.95], ["ok", 4.5, 4.75], ["lt", 5.7, 5.95], ["ok", 7.3, 7.55]],
              },
            },
          ],
        },
      ],
    },
                { type: "subheading", text: "Findings" },
    {
      type: "columns",
      divider: true,
      items: [
        {
          figure: fig("multiview/staging", 1600, 899, "The staging concept: selected games collect in an area below the video"),
          title: "Staging",
          text: [
            "🟢 **Visual feedback** aided in comprehension",
            "🔴 **Inefficient** due to having to traverse the whole screen, vertically on the right, horizontally on the left",
            "🟠 Users struggled with discovering the 'confirm' button",
          ],
        },
        {
          figure: fig("multiview/inline", 1600, 899, "The inline concept: a checklist of games with some already selected"),
          title: "Inline",
          text: [
            "🟢 More **efficient** to navigate",
            "🔴 Significant **confusion** about whether selections were added, especially if some of them were in different tabs",
            "🟠 Users struggled with discovering the 'confirm' button",
          ],
        },
      ],
    },
     {
      type: "p",
      text: "Overall, the biggest hurdle of the 'all at once' model was making it obvious that the **user had to explicitly confirm** their new build. ",
    },
      { type: "subheading", text: "Launch" },
    {
      type: "p",
      text: "After the study and a few rounds of design and engineering feedback, we landed on a **hybrid approach**: the visual **staging area**, with the interaction **streamlined** into a more contained part of the screen. The trickiest part was the 'confirm' action.",
    },
    {
      type: "columns",
      divider: true,
      items: [
        {
          title: "From Staging: see your picks",
          text: "Every selection shows up as a thumbnail in a strip as soon as it's chosen. The video can no longer update instantly, but the builder still answers every click.",
        },
        {
          title: "From Inline: stay in the list",
          text: "Viewers go down one list and check off what they want, without having to travel across the screen.",
        },
        {
          title: "The confirm: one press away",
          text: "Both concepts lost people at the 'confirm' step. In the launch design, pressing back from the list jumps the focus straight to the strip and its 'Watch new multiview' label, so building is one more press from anywhere in the list.",
        },
      ],
    },
    {
      type: "tv",
      screen: {
        src: "/work/multiview/launch-build-poster.jpg",
        width: 1024,
        height: 576,
        alt: "The launch design on TV: OK opens the builder with The Weather Channel LIVE and Seahawks at 49ers in the strip, down moves into the list, OK adds The Office and The Golden Bachelorette to the strip, back jumps focus to the strip and its Watch new multiview label, and OK builds the multiview after a loading screen, which plays all four programs full screen",
      },
      video: "/work/multiview/launch-build.mp4",
      remote: {
        thumb: [[0.2, "off"], [0.6, "ok"], [1.4, "ok"], [1.95, "dn"], [3.4, "dn"], [3.95, "ok"], [4.6, "ok"], [5.15, "dn"], [5.8, "dn"], [6.35, "ok"], [7.0, "ok"], [7.55, "bk"], [8.2, "bk"], [8.75, "ok"], [9.55, "ok"], [10.0, "off"]],
        presses: [["ok", 1.05, 1.3], ["dn", 2.25, 2.5], ["dn", 2.65, 2.9], ["dn", 3.05, 3.3], ["ok", 4.25, 4.5], ["dn", 5.45, 5.7], ["ok", 6.65, 6.9], ["bk", 7.85, 8.1], ["ok", 9.05, 9.3]],
      },
    },
     {
      type: "p",
      text: "This launched ([announced by our CEO, Neal Mohan](https://x.com/nealmohan/status/2049170390946291717)) just after I left YouTube and the public reception has been strongly positive.",
    },
    {
      type: "links",
      items: [
        { text: "The Verge", href: "https://www.theverge.com/streaming/919958/youtube-tv-custom-multiview-channel" },
        { text: "Variety", href: "https://variety.com/2026/tv/news/youtube-tv-customized-multiview-full-channel-lineup-1236732397/" },
        { text: "PCMag", href: "https://www.pcmag.com/news/youtube-tv-multiview-feature-just-got-a-lot-more-useful" },
      ],
    },
    { type: "subheading", text: "How I'd measure it" },
    {
      type: "p",
      text: "Although I don’t have actual data to measure the success of the launch, metrics I would be interested in, in order to further improve the experience would be:",
    },
    {
      type: "list",
      items: [
        "Build completion rate vs. abandonment",
        "Build-to-watch time (latency)",
        "Watch time from builder vs. from premade recommendations",
      ],
    },
    { type: "heading", text: "💭 Tradeoffs & learnings", noSubLinks: true, boxed: true },
    {
      type: "terms",
      items: [
         {
          term: "A preference isn't the same as a win",
          text: "When I was asked to rethink the fundamental model of the builder, I pushed back pretty hard, because our own research favored 'one at a time'. What I learned is that the real win for users was choice and control, which far outweighed their preference for a particular interaction.",
        },
        {
          term: "Best for the product isn't always best UX",
          text: "I would rather everyone be able to use multiview than only the viewers with the best devices. But designing for the lowest common denominator device adds limits, and sometimes complexity, for the many viewers who could have had something better. I committed to the decision, and kept pushing for a best-in-class experience within its constraints.",
        },
       
        {
          term: "Tradeoffs aren't always bad in context",
          text: "Late in the project I learned that, in rare cases, a custom multiview could take a noticeable while to stitch together. I designed several solutions for that wait, and engineering turned them down. Once I dug into the numbers, I understood that it isn't worth over-designing for edge cases, though they shouldn't be ignored either. Less is more here.",
        },
        {
          term: "What I'd still push for",
          text: "Motion and color sampling were treated as nice-to-haves. To me they aren't just finesse. Motion goes a long way in helping people understand what just happened, especially on TV, where the remote in your hand is so disconnected from the screen.",
        },
        {
          term: "Where I'd take it next",
          text: "A more dynamic and intelligent viewing experience. With content as dynamic as sports, a viewer shouldn't have to work to follow every moment of every game. Multiview can identify when and where something exciting is happening and bring the viewer's attention there, enlarging what matters to them (e.g. their Fantasy player is in the Red Zone!) at the right moment.",
        },
      ],
    },
  ],
  
};
