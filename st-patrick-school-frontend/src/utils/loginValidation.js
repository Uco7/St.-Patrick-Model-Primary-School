const validateForm = (email, password, setFieldErrors) => {
    const errors = {
        email: "",
        password: "",
        general: ""
    };

    // Validate email
    if (!email.trim()) {
        errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errors.email = "Please enter a valid email address.";
    }

    // Validate password
    if (typeof password !== "string" || password.length === 0) {
        errors.password = "Password is required.";
    }

    setFieldErrors(errors);

    return !errors.email && !errors.password;
};

export default validateForm;