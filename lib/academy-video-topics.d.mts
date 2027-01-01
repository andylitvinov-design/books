import type {LibraryFeedItem} from "../components/library-feed";
import type {AcademyVideoSelection,AcademyVideoTopic} from "./academy-navigation.mjs";
export function matchesAcademyVideoPractice(video:LibraryFeedItem,topic:AcademyVideoTopic):boolean;
export function academyPracticeFeed(items:LibraryFeedItem[],selection:AcademyVideoSelection,video?:string):{items:LibraryFeedItem[];selected?:LibraryFeedItem};
