"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from 'next/navigation'; 
import "../../app/globals.css";
import Link from "next/link";

export default function Register() {
  const [formData, setFormData] = useState({
    name: "",
    department: "",
    designation: "",
    extension_number: "",
    email: "",
    role: "",
    password: "",
    password_confirmation: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const router = useRouter();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSuccess("");

    // ✅ Client-side password match check
    if (formData.password !== formData.password_confirmation) {
      setErrors({ password_confirmation: ["Passwords do not match"] });
      return;
    }
    if (!emailRegex.test(formData.email)) {
      setErrors({ email: ["Invalid email format"] });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("http://10.101.108.118/nyuma/public/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json", // ✅ Important: Tell Laravel we expect JSON
        },
        body: JSON.stringify(formData),
      });

      // ✅ DEBUG: Log the response to see what we're getting
      console.log('Response status:', res.status);
      console.log('Response content type:', res.headers.get('content-type'));
      
      // ✅ Check if response is JSON
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response');
      }

      const data = await res.json();
      console.log('Response data:', data);

      if (!res.ok) {
        console.log('Error response:', { status: res.status, data });
        
        // ✅ Handle Laravel validation errors (status 422)
        if (res.status === 422 && data.errors) {
          console.log('Setting validation errors:', data.errors);
          setErrors(data.errors);
        }
        // ✅ Handle other structured errors  
        else if (data.message) {
          // Check if it's an email-related error
          if (data.message.toLowerCase().includes('email')) {
            setErrors({ email: [data.message] });
          } else {
            setErrors({ general: [data.message] });
          }
        }
        // ✅ Handle different error structures
        else if (data.error) {
          setErrors({ general: [data.error] });
        }
        // ✅ Fallback based on status code
        else {
          switch (res.status) {
            case 422:
              setErrors({ general: ["Validation failed. Please check your inputs."] });
              break;
            case 409:
              setErrors({ email: ["This email is already registered."] });
              break;
            case 500:
              setErrors({ general: ["Server error. Please try again later."] });
              break;
            default:
              setErrors({ general: [`Request failed (${res.status})`] });
          }
        }
        setLoading(false);
        return;
      }

      // ✅ Success handling
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      setSuccess("Registration successful! You can now log in.");
      setFormData({
        name: "",
        department: "",
        designation: "",
        extension_number: "",
        email: "",
        role: "",
        password: "",
        password_confirmation: "",
      });

      router.push('/auth/signin');
    } catch (err) {
      console.error('Registration error details:', err);
      
      // ✅ ENHANCED: Better error handling for different types of failures
      if (err.name === 'SyntaxError') {
        // This usually means the response wasn't valid JSON
        setErrors({ general: ["Server returned an invalid response. Please try again."] });
      } else if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        setErrors({ general: ["Network error. Please check your internet connection."] });
      } else if (err.message.includes('timeout')) {
        setErrors({ general: ["Request timeout. Please try again."] });
      } else {
        setErrors({ general: [`Error: ${err.message}`] });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lg:grid lg:grid-cols-2 lg:gap-8">
      {/* Left Column */}
      <div className="mx-auto text-center p-[100px]">
        <h1 className="text-3xl font-bold text-blue-900/70 font-kalnia5">
          SDEP ICT SUPPORT
        </h1>
       <Image alt="ICT Support" src="../../full.png" width="560" height="560" />
      </div>

      {/* Right Column */}
      <div className="p-[50px]">
        <div className="bg-white w-[400px] h-full p-4 ml-28">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* ✅ FIXED: Display general errors properly */}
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
            
            {success && (
              <div className="bg-green-50 border border-green-200 rounded-md p-3">
                <p className="text-green-600 text-sm">{success}</p>
              </div>
            )}

            {/* Name */}
            <div>
              <input
                type="text"
                name="name"
                placeholder="Name"
                value={formData.name}
                onChange={handleChange}
                className={`px-2 h-[40px] cursor-pointer block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                  errors.name ? 'ring-red-500' : 'ring-gray-300'
                } focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm`}
                required
              />
              {errors.name && (
                <p className="text-red-500 text-sm mt-1">
                  {Array.isArray(errors.name) ? errors.name[0] : errors.name}
                </p>
              )}
            </div>

            {/* Department */}
            <div>
              <input
                type="text"
                name="department"
                placeholder="Department"
                value={formData.department}
                onChange={handleChange}
                className={`px-2 h-[40px] cursor-pointer block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                  errors.department ? 'ring-red-500' : 'ring-gray-300'
                } focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm`}
                required
              />
              {errors.department && (
                <p className="text-red-500 text-sm mt-1">
                  {Array.isArray(errors.department) ? errors.department[0] : errors.department}
                </p>
              )}
            </div>

            {/* Designation */}
            <div>
              <input
                type="text"
                name="designation"
                placeholder="Designation"
                value={formData.designation}
                onChange={handleChange}
                className={`px-2 h-[40px] cursor-pointer block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                  errors.designation ? 'ring-red-500' : 'ring-gray-300'
                } focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm`}
                required
              />
              {errors.designation && (
                <p className="text-red-500 text-sm mt-1">
                  {Array.isArray(errors.designation) ? errors.designation[0] : errors.designation}
                </p>
              )}
            </div>

            {/* Extension Number */}
            <div>
              <input
                type="number"
                name="extension_number"
                placeholder="Extension Number"
                value={formData.extension_number}
                onChange={handleChange}
                className={`px-2 h-[40px] cursor-pointer block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                  errors.extension_number ? 'ring-red-500' : 'ring-gray-300'
                } focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm`}
                required
              />
              {errors.extension_number && (
                <p className="text-red-500 text-sm mt-1">
                  {Array.isArray(errors.extension_number) ? errors.extension_number[0] : errors.extension_number}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
                className={`px-2 h-[40px] cursor-pointer block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                  errors.email ? 'ring-red-500' : 'ring-gray-300'
                } focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm`}
                required
              />
              {errors.email && (
                <p className="text-red-500 text-sm mt-1">
                  {Array.isArray(errors.email) ? errors.email[0] : errors.email}
                </p>
              )}
            </div>

            {/* Role */}
            <div>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className={`px-2 h-[40px] cursor-pointer block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                  errors.role ? 'ring-red-500' : 'ring-gray-300'
                } focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm cursor-pointer`}
                required
              >
                <option value="">Choose role...</option>
                <option value="admin">Admin</option>
                <option value="ict_staff">ICT Staff</option>
                <option value="other_staff">Other Staff</option>
              </select>
              {errors.role && (
                <p className="text-red-500 text-sm mt-1">
                  {Array.isArray(errors.role) ? errors.role[0] : errors.role}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`px-2 h-[40px] pr-10 cursor-pointer block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                    errors.password ? 'ring-red-500' : 'ring-gray-300'
                  } focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700"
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
                <p className="text-red-500 text-sm mt-1">
                  {Array.isArray(errors.password) ? errors.password[0] : errors.password}
                </p>
              )}
            </div>

            {/* Password Confirmation */}
            <div>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="password_confirmation"
                  placeholder="Confirm Password"
                  value={formData.password_confirmation}
                  onChange={handleChange}
                  className={`px-2 h-[40px] pr-10 cursor-pointer block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ${
                    errors.password_confirmation ? 'ring-red-500' : 'ring-gray-300'
                  } focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700"
                >
                  {showConfirmPassword ? (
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
              {errors.password_confirmation && (
                <p className="text-red-500 text-sm mt-1">
                  {Array.isArray(errors.password_confirmation) ? errors.password_confirmation[0] : errors.password_confirmation}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Registering..." : "Register"}
            </button>
            
            <div className="text-blue-900/90 text-center">
              Already have an account?
              <span className="underline">
                <Link href="/auth/signin"> log in</Link>
              </span>
            </div>
            
            <div className="text-blue-900/90 text-center">
              Lost password? Please talk to your ICT Admin
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}