import type { FieldSenseData } from "./adapter";

export type FieldSenseHooks = {
  nav: (path: string) => void;
  signOut: () => void;
  setSegment: (empId: string, segment: string) => Promise<void>;
  addComment: (empId: string, note: string) => Promise<void>;
  addAction: (a: {
    title: string;
    category: string;
    owner_email: string;
    emp_id: string | null;
    emp_name: string | null;
    context: string;
  }) => Promise<string>;
  doneAction: (id: string | undefined) => Promise<void>;
};

export function mountFieldSense(
  data: FieldSenseData,
  hooks: FieldSenseHooks,
  logo: string,
): { update: (d: FieldSenseData) => void; destroy: () => void };
