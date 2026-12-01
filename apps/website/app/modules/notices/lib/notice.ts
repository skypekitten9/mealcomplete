/** A one-time message for the next page, such as `Created "Lentil soup" (private).` */
export interface Notice {
  /** Tells two notices with the same message apart, so each is shown once. */
  id: string;
  message: string;
}
