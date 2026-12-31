// Public originals from https://www.youtube.com/@aatapro, selected by the
// owner for Academy on 2026-12-31. Durations come from the YouTube player.
// Keep this list independent of course materials and unlisted recordings.
export const AATA_PRACTICE_GROUP = "aata-original-practices";
const recordings = [
  {
    youtubeId: "HqfixazXqRY", durationVerifiedSeconds: 534,
    title: "Sun Flight Meditation · Step 1",
    description: "Ground yourself, follow your breath and imagine flying towards the sun.",
    topicTags: ["energy", "practices", "meaning"],
  },
  {
    youtubeId: "w2BN-HYmHUk", durationVerifiedSeconds: 947,
    title: "Tantra Reiki Practice",
    description: "Notice the sensations in your hands and body as Andrey guides you through a Tantra Reiki practice.",
    topicTags: ["energy", "practices", "relationships"],
  },
  {
    youtubeId: "wp-wywZlHO0", durationVerifiedSeconds: 1427,
    title: "Tantric Energy Meditation",
    description: "Explore the impulse to move while staying aware of your breath and the ground beneath you.",
    topicTags: ["energy", "practices"],
  },
  {
    youtubeId: "80xZ7jN6o2Y", durationVerifiedSeconds: 2538,
    title: "Reiki Yggdrasil Meditation",
    description: "Follow a full guided meditation with the Tree of Life, moving your attention through the body and the chakras.",
    topicTags: ["energy", "practices", "meaning"],
  },
];

/** @returns {import("../../components/library-feed").LibraryFeedItem[]} */
export function publicAataPractices() {
  return recordings.map(recording => ({
    ...recording, topicTags: [...recording.topicTags],
    id: "aata-practice-" + recording.youtubeId,
    kind: "video", href: "https://www.youtube.com/watch?v=" + recording.youtubeId,
    sourceGroup: AATA_PRACTICE_GROUP, sourceLabel: "AATA · Temple Arts Academy",
    author: "Andrey Litvinov", audioLanguage: "en",
    sourceApproved: true, curation: "verified",
    directions: ["reiki_energy"], contentType: "soft_meditation",
  }));
}

// The duration exception is tied to the exact owner selection. Neither
// another upload nor a database candidate can qualify by group alone.
export function isPublicAataPractice(video) {
  return video.sourceGroup === AATA_PRACTICE_GROUP && video.kind === "video" &&
    video.audioLanguage === "en" && video.sourceApproved === true &&
    video.curation === "verified" && video.contentType === "soft_meditation" &&
    !video.editorial_status && !video.embed_status && !video.rights_status &&
    !video.seriesId && video.seriesOrder == null && video.mytubeLessonOrder == null &&
    !video.videoSrc && video.playbackMode !== "youtube_only" &&
    recordings.some(r => r.youtubeId === video.youtubeId &&
      r.durationVerifiedSeconds === video.durationVerifiedSeconds);
}
