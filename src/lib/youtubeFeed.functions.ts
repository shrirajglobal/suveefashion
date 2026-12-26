import { createServerFn } from "@tanstack/react-start";

export interface YouTubeFeedVideo { videoId: string; title: string; thumbnail: string }

/** Latest videos from the Suvee Fashion YouTube channel; an empty list when the feed cannot be read. */
export const youtubeFeed = createServerFn({ method: "GET" }).handler(async (): Promise<{ videos: YouTubeFeedVideo[] }> => {
  try {
    const channelHandle = "suveefashion";
    let rssRes = await fetch(`https://www.youtube.com/feeds/videos.xml?user=${channelHandle}`);
    // If that fails, read the channel page to find the channel ID.
    if (!rssRes.ok) {
      const pageRes = await fetch(`https://www.youtube.com/@${channelHandle}`, { headers: { "User-Agent": "Mozilla/5.0" } });
      const channelId = (await pageRes.text()).match(/"channelId":"(UC[^"]+)"/)?.[1];
      if (!channelId) throw new Error("Could not resolve channel ID");
      rssRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
    }
    if (!rssRes.ok) throw new Error("Failed to fetch YouTube feed");
    const xml = await rssRes.text();
    const videos: YouTubeFeedVideo[] = [];
    for (const match of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
      if (videos.length >= 7) break;
      const entry = match[1] ?? "";
      const videoId = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
      if (!videoId) continue;
      videos.push({ videoId, title: entry.match(/<title>([^<]+)<\/title>/)?.[1] ?? "", thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` });
    }
    return { videos };
  } catch (error) {
    console.error("youtube feed error:", error);
    return { videos: [] };
  }
});
