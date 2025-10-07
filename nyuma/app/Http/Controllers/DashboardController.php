<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;

class DashboardController extends Controller
{
    public function index()
    {
        $user = Auth::user();

        if (!$user) {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }

        // Redirect / respond based on role
        switch ($user->role) {
            case 'admin':
                return $this->adminDashboard();

            case 'ict_staff':
                return $this->ictStaffDashboard();

            case 'other_staff':
                return $this->staffDashboard();

            default:
                return response()->json([
                    'message' => 'Role not recognized'
                ], 403);
        }
    }

    /**
     * Dashboard for Admin
     */
    protected function adminDashboard()
    {
        // Example data (replace with real models if needed)
        $stats = [
            'total_users' => User::count(),
            'message'     => 'Welcome Admin, here are your stats.'
        ];

        return response()->json([
            'role'      => 'admin',
            'dashboard' => $stats
        ]);
    }

    /**
     * Dashboard for ICT Staff
     */
    protected function ictStaffDashboard()
    {
        $data = [
            'assigned_tickets' => [], // Replace with real data
            'message'          => 'Welcome ICT Staff, here are your tasks.'
        ];

        return response()->json([
            'role'      => 'ict_staff',
            'dashboard' => $data
        ]);
    }

    /**
     * Dashboard for Other Staff
     */
    protected function staffDashboard()
    {
        $data = [
            'tasks'   => [], // Replace with real data
            'message' => 'Welcome Staff, here is your dashboard.'
        ];

        return response()->json([
            'role'      => 'other_staff',
            'dashboard' => $data
        ]);
    }
}
