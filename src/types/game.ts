export interface Game {
    id: string; // UUID
    title: string;
    description: string;
    image: string; // anciennement img
    steam: string | null; // anciennement steam_link
    link: string | null; // anciennement download_link
    client: string | null; // anciennement client_link
    displayed: boolean;
    created_at: string;
    updated_at: string;
}