export type IdeasTopic = "relationships" | "stress" | "resources" | "work" | "direction";
export declare const ideaTopics: ReadonlyArray<IdeasTopic>;
export declare function matchIdeasTopic(question: string): { topic: IdeasTopic; matched: boolean };
export declare function tokensFor(text: string): string[];
