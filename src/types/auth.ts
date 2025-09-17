export interface User {
    id: number;
    email: string;
    password: string;
    name: string;
    created_at: Date;
    updated_at: Date;
    roles: string;
    token: string;
}