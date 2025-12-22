export interface Cheat {
    id: string; // UUID
    name: string;
    game_id: string | null; // UUID référence vers game
    mode: string | null;
    platform: string | null;
    crack: boolean | null;
    client: string | null;
    extension: string | null;
    link: string | null;
    statut: string | null;
    vip: boolean;
    semi_vip: boolean;
    created_at: string;
    updated_at: string;
}