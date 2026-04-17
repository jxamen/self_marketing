export type LoginFormProps = {
    email: string;
    password: string;
    error: string;
    loading: boolean;
    brandName: string;
    logoUrl: string;
    onEmailChange: (v: string) => void;
    onPasswordChange: (v: string) => void;
    onSubmit: (e: React.FormEvent) => void;
};
