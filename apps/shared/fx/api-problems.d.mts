export declare const FX_PROBLEM_DOCS_URL: string;
export declare const FX_API_PROBLEMS: readonly {
  code: string;
  status: number;
  title: string;
  hint: string;
  nextAction: string;
}[];
export declare function fxProblemType(code: string): string;
