export type RegisterForm = {
    email: string;
    password: string;
    passwordConfirm: string;
    name: string;
    phone: string;
};

export type RegisterFormProps = {
    form: RegisterForm;
    error: string;
    loading: boolean;
    brandName: string;
    logoUrl: string;
    onChange: (field: keyof RegisterForm, value: string) => void;
    onSubmit: (e: React.FormEvent) => void;
};
