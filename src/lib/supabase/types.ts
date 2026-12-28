export interface Subject {
  id: string;
  name_bn: string;
  name_en: string;
  subject_code: string | null;
  subject_kind: "compulsory" | "group" | "optional" | null;
  paper_count: number | null;
  chapter_count?: number;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  done: boolean;
}
