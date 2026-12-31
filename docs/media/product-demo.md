## What it does

`product-demo` makes a demo video of your product in your brand's style. For software, it opens each feature's screen in your browser, screenshots it, and rebuilds it in HTML so every part can move: a card slides in, a field types itself, a number counts up. For a physical product, real product photos drive every shot. It writes a script and a storyboard, records a local voiceover with word timings through [narrate](./narrate.md), and renders in [HyperFrames](https://github.com/heygen-com/hyperframes).

The defining constraint: nothing is animated or rendered before you approve the storyboard, a page with every line of the script beside the frame planned for it. Rendering takes the most time; changing a storyboard takes none.

The approach follows Ben AI's video [Claude Design 2.0 is Unbelievably Good](https://www.youtube.com/watch?v=6JkQlMufzGE).

## When to reach for it

Type `/product-demo` with the product's name or URL. The agent never starts it on its own. It reads your `DESIGN.md` from [design-system](../design/design-system.md). For a launch film led by one idea rather than a tour of features, use [cinetic-studio](./cinetic-studio.md). For an explainer about a topic, use [explainer-video](./explainer-video.md).

## Prerequisites

The Claude-in-Chrome extension in your browser, for your app's screens and for demo references on Product Hunt and Product Video Examples (when you are signed in there); when you say Brave, the agent uses [brave-browser](../development/brave-browser.md). A renderer: the HyperFrames plugin (`claude plugin marketplace add heygen-com/hyperframes`, then `claude plugin install hyperframes@hyperframes`; Node 22 or newer), or the scene kit in [explainer-video](./explainer-video.md), which needs no plugin. [narrate](./narrate.md) for the voiceover and [gen-media](./gen-media.md) for B-roll, music and product shots.

## Keep it short

Three to five features. Every extra feature makes the demo longer and harder to follow. For each one you say where it lives in the app and the state to show it in, so the agent does not spend its time hunting for it.

## It's working if

- Each rebuilt screen matches its screenshot at a glance, with sample data only.
- The storyboard was approved before the first full render.
- On-screen events land on the words that name them.
- `demo/recipe.md` records what worked, so the next demo starts from it.
