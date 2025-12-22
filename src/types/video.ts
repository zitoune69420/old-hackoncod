export interface Video {
    id: string; // UUID
    title: string;
    description: string | null;
    image: string | null; // anciennement img
    link: string;
    created_at: string;
    updated_at: string;
}