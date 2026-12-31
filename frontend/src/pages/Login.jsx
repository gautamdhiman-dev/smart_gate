import { useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { ToastContainer, toast, Slide } from 'react-toastify';
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CircleCheck, CircleX, TriangleAlert, Info } from "lucide-react";
import "react-toastify/dist/ReactToastify.css";
import {
    User,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ChevronDown,
    ArrowRight,
} from "lucide-react";
import logo from "../assets/logo.png";

const validationSchema = Yup.object({
    role: Yup.string()
        .oneOf(["admin", "teacher", "student"], "Please select a valid role")
        .required("Please select a role"),
    email: Yup.string()
        .trim()
        .email("Enter a valid email address")
        .required("Email address is required"),
    password: Yup.string()
        .min(6, "Password must be at least 6 characters")
        .required("Password is required"),
});


function Field({ icon: Icon, error, children }) {
    return (
        <div>
            <div
                className={`relative h-12 rounded-lg border-2 bg-slate-50 transition focus-within:ring-2 ${error
                    ? "border-red-400 focus-within:ring-red-200"
                    : "border-slate-300 focus-within:border-[#f2b632] focus-within:ring-[#f2b632]/30"
                    }`}
            >
                <Icon
                    className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#04204f]"
                    fill="currentColor"
                    aria-hidden="true"
                />
                {children}
            </div>
            {error && <p className="mt-1 ml-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}

export const Login = () => {
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate()
    const { login } = useAuth();

    const formik = useFormik({
        initialValues: {
            role: "",
            email: "",
            password: ""
        },
        validationSchema,
        onSubmit: async (values, { resetForm }) => {
            try {
                const response = await fetch(
                    `http://localhost:3000/api/auth/${values.role}/login`,
                    {
                        method: 'POST',
                        credentials: 'include',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(values)
                    }
                )

                const data = await response.json()
                console.log(data)

                if (!data.success) {
                    toast.error(data.message);
                } else {
                    toast.success(data.message);

                    login(data.user);

                    resetForm();

                    const profileRoutes = {
                        HOD: "/admin/profile",
                        DIRECTOR: "/admin/profile",
                        TEACHER: "/teacher/profile",
                        STUDENT: "/student/profile"
                    };

                    setTimeout(() => {
                        navigate(profileRoutes[data.user.role]);
                    }, 1500);
                }
            } catch (e) {
                console.log(e)
            }
        }
    });

    const err = (name) => formik.touched[name] && formik.errors[name];

    const inputClass =
        "h-full w-full bg-transparent pl-12 pr-11 text-sm sm:text-base text-slate-700 placeholder:text-slate-500 outline-none";

    return (
        <>
            <ToastContainer
                position="top-center"
                autoClose={3000}
                theme="light"
                transition={Slide}
                newestOnTop
                closeOnClick
                pauseOnHover
                draggable
                className="!left-0 !right-0 !mx-auto !w-[calc(100vw-24px)] !max-w-[380px] !transform-none"
                toastClassName="!bg-[#f8f9fb] !text-[#04204f] !border-2 !border-[#f2b632] !rounded-xl !shadow-lg !min-h-[64px] !px-4 !py-3"
                bodyClassName="!m-0 !p-0 !text-[15px] !font-medium"
                progressClassName="!bg-[#f2b632] !h-[3px]"
                style={{ top: "10%" }}
                icon={({ type }) => {
                    switch (type) {
                        case "success":
                            return <CircleCheck className="text-green-600" size={26} />;
                        case "error":
                            return <CircleX className="text-red-600" size={26} />;
                        case "warning":
                            return <TriangleAlert className="text-amber-600" size={26} />;
                        default:
                            return <Info className="text-[#04204f]" size={26} />;
                    }
                }}
            />
            <main className="flex min-h-[calc(100vh-88px)] sm:min-h-[calc(100vh-104px)] flex-col items-center justify-center bg-[#04204f] px-4 py-4 sm:py-6">
                <div className="flex items-center gap-4">
                    <img
                        src={logo}
                        alt="MAIMT logo"
                        className="h-12 w-auto object-contain sm:h-14"
                    />
                    <div className="h-12 w-px bg-white/80 sm:h-14" />
                    <span className="font-serif text-3xl font-bold tracking-wide text-white sm:text-4xl">
                        MAIMT
                    </span>
                </div>

                <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                    Smart <span className="text-[#f2b632]">Gate</span>
                </h1>

                <form
                    onSubmit={formik.handleSubmit}
                    noValidate
                    className="mt-6 w-full max-w-[420px] rounded-2xl border-2 border-[#f2b632] bg-white p-6"
                >
                    <div className="space-y-4">

                        <Field icon={User} error={err("role")}>
                            <select
                                name="role"
                                aria-label="Select role"
                                value={formik.values.role}
                                onChange={formik.handleChange}
                                onBlur={formik.handleBlur}
                                className={`${inputClass} cursor-pointer appearance-none ${formik.values.role === "" ? "text-slate-500" : ""
                                    }`}
                            >
                                <option value="" disabled>
                                    Select Role
                                </option>
                                <option value="admin">Admin</option>
                                <option value="teacher">Teacher</option>
                                <option value="student">Student</option>
                            </select>
                            <ChevronDown
                                className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#04204f]"
                                strokeWidth={3}
                                aria-hidden="true"
                            />
                        </Field>

                        {/* Email */}
                        <Field icon={Mail} error={err("email")}>
                            <input
                                type="email"
                                name="email"
                                placeholder="Email Address"
                                aria-label="Email address"
                                autoComplete="email"
                                value={formik.values.email}
                                onChange={formik.handleChange}
                                onBlur={formik.handleBlur}
                                className={inputClass}
                            />
                        </Field>

                        {/* Password */}
                        <Field icon={Lock} error={err("password")}>
                            <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Password"
                                aria-label="Password"
                                autoComplete="current-password"
                                value={formik.values.password}
                                onChange={formik.handleChange}
                                onBlur={formik.handleBlur}
                                className={inputClass}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((s) => !s)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#04204f]"
                            >
                                {showPassword ? (
                                    <Eye className="h-5 w-5" />
                                ) : (
                                    <EyeOff className="h-5 w-5" />
                                )}
                            </button>
                        </Field>
                    </div>

                    {/* Forgot password */}
                    <div className="mt-3 text-right">
                        <Link
                            to="/forgot-password"
                            className="text-sm font-medium text-[#04204f] hover:underline"
                        >
                            Forgot Password?
                        </Link>
                    </div>

                    {/* Submit btn */}
                    <button
                        type="submit"
                        className="mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#f2b632] bg-[#04204f] text-base font-semibold text-white transition hover:bg-[#062c6b] focus:outline-none focus:ring-2 focus:ring-[#f2b632] focus:ring-offset-2"
                    >
                        Login
                        <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                </form>
            </main>
        </>
    );
}