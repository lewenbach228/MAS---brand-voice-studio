export type DraftDocumentStatus = "draft" | "blocked";
export const contentFormats = [
  "linkedin_post",
  "facebook_post",
  "instagram_caption",
  "x_thread",
  "newsletter_intro"
] as const;
export type ContentFormat = (typeof contentFormats)[number];

export type DraftDocumentSection = {
  readonly title: string;
  readonly content: string;
};

export type DraftDocumentProps = {
  readonly id: string;
  readonly runId: string;
  readonly researchPacketId: string;
  readonly factCheckReportId?: string;
  readonly promptVersionId: string;
  readonly status: DraftDocumentStatus;
  readonly title: string;
  readonly format: ContentFormat;
  readonly sections: readonly DraftDocumentSection[];
  readonly sourceUrls: readonly string[];
  readonly warnings: readonly string[];
  readonly createdAt: Date;
};

export class DraftDocument {
  private constructor(private readonly props: DraftDocumentProps) {}

  static create(props: DraftDocumentProps): DraftDocument {
    if (props.title.trim().length === 0) {
      throw new Error("Draft title cannot be empty.");
    }

    if (props.sections.length === 0) {
      throw new Error("Draft must contain at least one section.");
    }

    if (props.status === "draft" && props.sourceUrls.length === 0) {
      throw new Error("Publishable drafts must reference at least one source URL.");
    }

    return new DraftDocument(props);
  }

  get id(): string {
    return this.props.id;
  }

  toJSON(): DraftDocumentProps {
    return { ...this.props };
  }
}
