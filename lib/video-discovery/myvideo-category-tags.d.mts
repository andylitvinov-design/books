export type MyVideoCategory = "energy" | "money" | "egypt" | "greek" | "other";
export const MY_VIDEO_CATEGORIES: readonly {id:Exclude<MyVideoCategory,"other">;label:Record<"ru"|"en"|"es",string>}[];
export function getMyVideoCategoryTags(video?:{youtubeId?:string;topicTags?:string[];categoryTags?:string[];traditions?:string[];sourceGroup?:string;title?:string;description?:string;seriesTitle?:string;lifeAreas?:string[]}):MyVideoCategory[];
export function matchesMyVideoCategory(video?:Parameters<typeof getMyVideoCategoryTags>[0],id?:string):boolean;
