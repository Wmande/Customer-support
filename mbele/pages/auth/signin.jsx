"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import "../../app/globals.css";
import Link from "next/link";

export default function Signin() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Clear field-specific errors when user starts typing
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: null });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch("http://10.101.108.118/nyuma/public/api/signin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json", // Important for Laravel JSON responses
        },
        body: JSON.stringify(formData),
      });

      // Debug logging
      console.log("Response status:", res.status);
      console.log("Response content type:", res.headers.get("content-type"));

      // Check if response is JSON
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server returned non-JSON response");
      }

      const data = await res.json();
      console.log("Response data:", data);

      if (!res.ok) {
        console.log("Error response:", { status: res.status, data });

        // Handle Laravel validation errors (status 422)
        if (res.status === 422 && data.errors) {
          console.log("Setting validation errors:", data.errors);
          setErrors(data.errors);
        }
        // Handle structured error messages
        else if (data.message) {
          // Check if it's an authentication error
          if (data.message.toLowerCase().includes("invalid") || 
              data.message.toLowerCase().includes("credentials") ||
              data.message.toLowerCase().includes("unauthorized")) {
            setErrors({ email: [data.message] });
          } else {
            setErrors({ general: [data.message] });
          }
        }
        // Handle other error structures
        else if (data.error) {
          setErrors({ general: [data.error] });
        }
        // Fallback based on status code
        else {
          switch (res.status) {
            case 401:
              setErrors({ email: ["Invalid email or password."] });
              break;
            case 422:
              setErrors({ general: ["Please check your inputs."] });
              break;
            case 429:
              setErrors({ general: ["Too many attempts. Please try again later."] });
              break;
            case 500:
              setErrors({ general: ["Server error. Please try again later."] });
              break;
            default:
              setErrors({ general: [`Login failed (${res.status})`] });
          }
        }
        setLoading(false);
        return;
      }

      // Success handling
      if (data.token) {
        localStorage.setItem("auth_token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        sessionStorage.removeItem("welcomeToastShown");

        setSuccess("Login successful! Redirecting...");

        // Role-based navigation
        setTimeout(() => {
          if (data.role === "admin") {
            router.push("/dashboards/admin/adminHome");
          } else if (data.role === "ict_staff") {
            router.push("/dashboards/ict/ictHome");
          } else if (data.role === "other_staff") {
            router.push("/dashboards/staff/staffHome");
          } else {
            router.push("/");
          }
        }, 1000);
      } else {
        setErrors({ general: ["Login failed - no token received"] });
      }
    } catch (err) {
      console.error("Login error details:", err);

      // Enhanced error handling for different types of failures
      if (err.name === "SyntaxError") {
        setErrors({ general: ["Server returned an invalid response. Please try again."] });
      } else if (err.message.includes("Failed to fetch") || err.message.includes("NetworkError")) {
        setErrors({ general: ["Network error. Please check your internet connection."] });
      } else if (err.message.includes("timeout")) {
        setErrors({ general: ["Request timeout. Please try again."] });
      } else {
        setErrors({ general: [`Error: ${err.message}`] });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lg:grid lg:grid-cols-2 lg:gap-8 min-h-screen">
      {/* Left Column */}
      <div className="mx-auto text-center p-[100px] flex flex-col justify-center">
        <h1 className="text-3xl font-bold text-blue-900/70 font-kalnia5 mb-8">
          SDEP ICT SUPPORT
        </h1>
        <Image 
          alt="ICT Support" 
          src="../../full.png" 
          width="560" 
          height="560" 
          className="mx-auto"
        />
      </div>

      {/* Right Column */}
      <div className="p-[50px] flex items-center justify-center">
        <div className="bg-white w-[400px] p-8 rounded-lg shadow-lg">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome Back</h2>
            <p className="text-gray-600">Please sign in to your account</p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* General Error Display */}
            {errors.general && (
              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                {Array.isArray(errors.general) ? (
                  errors.general.map((error, index) => (
                    <p key={index} className="text-red-600 text-sm">{error}</p>
                  ))
                ) : (
                  <p className="text-red-600 text-sm">{errors.general}</p>
                )}
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="bg-green-50 border border-green-200 rounded-md p-3">
                <p className="text-green-600 text-sm flex items-center">
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  {success}
                </p>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                className={`px-3 h-[44px] block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                  errors.email ? 'ring-red-500 focus:ring-red-500' : 'ring-gray-300 focus:ring-indigo-600'
                } focus:ring-2 focus:ring-inset sm:text-sm transition-colors`}
                required
              />
              {errors.email && (
                <p className="text-red-500 text-sm mt-1 flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {Array.isArray(errors.email) ? errors.email[0] : errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`px-3 h-[44px] pr-10 block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                    errors.password ? 'ring-red-500 focus:ring-red-500' : 'ring-gray-300 focus:ring-indigo-600'
                  } focus:ring-2 focus:ring-inset sm:text-sm transition-colors`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-sm mt-1 flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {Array.isArray(errors.password) ? errors.password[0] : errors.password}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center items-center px-4 py-3 border border-transparent rounded-md shadow-sm text-sm font-medium text-white transition-all duration-200 ${
                loading 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
              }`}
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>

            {/* Links */}
            <div className="space-y-4 text-center">
              <div className="text-blue-900/90">
                Don't have an account?{" "}
                <Link href="/auth/register" className="underline hover:text-blue-700 transition-colors">
                  Create one here
                </Link>
              </div>
              
              <div className="text-sm text-gray-600">
                Forgot your password?{" "}
                <span className="text-blue-600">Contact your ICT Admin</span>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}