<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use App\Models\User;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\DB;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Str;
use Carbon\Carbon;
use Illuminate\Database\QueryException;

class AuthController extends Controller
{
    /**
     * Signup (Register new user)
     */
    public function register(Request $request)
    {
        try {
            // ✅ Enhanced validation with custom messages
            $request->validate([
                'name'             => 'required|string|max:255',
                'department'       => 'nullable|string|max:255',
                'designation'      => 'nullable|string|max:255',
                'extension_number' => 'nullable|string|max:50',
                'email'            => 'required|string|email:rfc,dns|unique:users,email',
                'password'         => 'required|string|min:6|confirmed',
                'role'             => 'required|string|in:admin,ict_staff,other_staff',
            ], [
                'email.unique' => 'This email address is already registered.',
                'email.email' => 'Please provide a valid email address.',
                'password.min' => 'Password must be at least 6 characters long.',
                'password.confirmed' => 'Password confirmation does not match.',
                'role.in' => 'Please select a valid role.',
            ]);

            $user = User::create([
                'name'             => $request->name,
                'department'       => $request->department,
                'designation'      => $request->designation,
                'extension_number' => $request->extension_number,
                'email'            => $request->email,
                'password'         => Hash::make($request->password),
                'role'             => $request->role,
                'remember_token'   => $request->remember_token ?? null,
            ]);

            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'message' => 'User registered successfully',
                'token'   => $token,
                'role'    => $user->role,
                'user'    => $user,
            ], 201);

        } catch (ValidationException $e) {
            // ✅ This ensures validation errors are properly formatted
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors' => $e->errors()
            ], 422);

        } catch (QueryException $e) {
            // ✅ Handle database errors (like duplicate key constraints)
            if ($e->errorInfo[1] === 1062) { // MySQL duplicate entry error
                return response()->json([
                    'message' => 'Registration failed',
                    'errors' => [
                        'email' => ['This email address is already registered.']
                    ]
                ], 422);
            }
            
            return response()->json([
                'message' => 'Registration failed due to a server error.',
                'errors' => [
                    'general' => ['Please try again later.']
                ]
            ], 500);

        } catch (\Exception $e) {
            // ✅ Handle any other unexpected errors
            return response()->json([
                'message' => 'Registration failed',
                'errors' => [
                    'general' => ['An unexpected error occurred. Please try again.']
                ]
            ], 500);
        }
    }

    /**
     * Signin (Login user and return token)
     */
    public function signin(Request $request)
    {
        $request->validate([
            'email'    => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Invalid credentials.'],
            ]);
        }

        // delete old tokens (optional)
        $user->tokens()->delete();

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'token'   => $token,
            'role'    => $user->role,
            'user'    => $user,
        ], 200);
    }

    /**
     * Logout (Revoke token)
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully'
        ], 200);
    }

    public function getIctStaff()
    {
        $staff = User::where('role', 'ict_staff')->get(['id', 'name', 'email']);
        return response()->json($staff);
    }

    public function index() {
        return response()->json(User::all());
    }

    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        // Validate incoming fields
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'nullable|email|unique:users,email,' . $id, // allow empty or same email
            'role' => 'sometimes|string|in:other_staff,ict_staff,admin',
            'password' => 'nullable|string|min:6', // only required if provided
        ]);

        // If password is empty string, ignore it
        if (array_key_exists('password', $validated) && empty($validated['password'])) {
            unset($validated['password']);
        }

        // If password exists, hash it
        if (!empty($validated['password'])) {
            $validated['password'] = bcrypt($validated['password']);
        }

        $user->update($validated);

        return response()->json($user);
    }

    /**
     * Get current authenticated user profile
     */
    public function profile(Request $request)
    {
        return response()->json($request->user());
    }

    /**
     * Update authenticated user's profile (only extension number in your case)
     */
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'extension_number' => 'nullable|string|max:20',
        ]);

        $user->update($validated);

        return response()->json([
            'message' => 'Profile updated successfully',
            'user'    => $user,
        ]);
    }

    public function destroy($id) {
        $user = User::findOrFail($id);
        $user->delete();
        return response()->json(['message' => 'User deleted']);
    }

    public function forgotPassword(Request $request)
    {
        $request->validate([
            'email' => 'required|email|exists:users,email',
        ]);

        $status = Password::sendResetLink(
            $request->only('email')
        );

        return $status === Password::RESET_LINK_SENT
            ? response()->json(['message' => 'Reset link sent to your email'])
            : response()->json(['message' => 'Unable to send reset link'], 500);
    }

    public function resetPassword(Request $request)
    {
        $request->validate([
            'email' => 'required|email|exists:users,email',
            'token' => 'required',
            'password' => 'required|string|min:6|confirmed',
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                ])->setRememberToken(Str::random(60));

                $user->save();

                event(new PasswordReset($user));
            }
        );

        return $status === Password::PASSWORD_RESET
            ? response()->json(['message' => 'Password has been reset successfully'])
            : response()->json(['message' => 'Invalid token or email'], 500);
    }
}