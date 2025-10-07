<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Support\Facades\Auth;

class RoleMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure(\Illuminate\Http\Request): (\Illuminate\Http\Response|\Illuminate\Http\RedirectResponse)  $next
     * @param  string[]  ...$roles
     * @return \Illuminate\Http\Response|\Illuminate\Http\RedirectResponse
     */
    public function handle($request, Closure $next, ...$roles)
    {
        if (!Auth::check()) {
            return redirect('/signin')->with('error', 'Please login first.');
        }

        $user = Auth::user();

        // Check if the user's role matches one of the allowed roles
        if (!in_array($user->role, $roles)) {
            return redirect('/unauthorized')->with('error', 'You do not have permission to access this page.');
        }

        return $next($request);
    }
}
