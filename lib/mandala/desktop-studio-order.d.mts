export type StudioStep = "topic" | "format" | "styles";
export function orderStudioSteps<T>(children: T[], enabled: boolean, stepOf: (child: T) => StudioStep | undefined): T[];
