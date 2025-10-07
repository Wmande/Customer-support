<?php

namespace App\Http\Controllers;

use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class TicketController extends Controller
{
    // Store a new ticket
    public function store(Request $request)
    {
        $validated = $request->validate([
            'phoneNumber'  => 'required|string|regex:/^[+]?[0-9]+$/|max:20',
            'roomNumber'   => 'required|string|max:50',
            'description'  => 'required|string',
            'status'       => 'in:open,in_progress,closed'
        ]);
        $user = Auth::user();

        $ticketData = [
            'phone_number' => $validated['phoneNumber'],
            'room_number'  => $validated['roomNumber'],
            'name'         => $user->name,
            'department'   => $user->department,   // ✅ auto-fill user name
            'description'  => $validated['description'],
            'status'       => 'open',               // ✅ always default
            'user_id'      => Auth::id(),           // ✅ link ticket to logged-in user
        ];
         // ✅ If the user is ICT staff, auto-assign them
        if ($user->role === 'ict_staff') {
            $ticketData['assigned_to'] = $user->id;
        }

        $ticket = Ticket::create($ticketData);

            return response()->json([
            'message' => 'Ticket created successfully',
            'ticket'  => $ticket->load('user:id,name,email,department', 'assignedStaff:id,name,email'),
        ], 201);
    }

    // Get all tickets (Admin use-case)
    public function index()
    {
        return response()->json(
            Ticket::with(['user:id,name,email,department', 'assignedStaff:id,name,email']) // ✅ prevent exposing sensitive fields
                ->latest()
                ->get()
        );
    }

    // Get only the current user's tickets
    public function myTickets()
    {
        $tickets = Ticket::with(['user:id,name,email,department', 'assignedStaff:id,name,email'])
            ->where('user_id', Auth::id())
            ->latest()
            ->get();


        return response()->json($tickets);
    }

    // Show a single ticket
    public function show($id)
    {
       $ticket = Ticket::with(['user:id,name,email,department', 'assignedStaff:id,name,email'])->findOrFail($id);


        // ✅ Ensure user can only see their own ticket (unless admin)
        if ($ticket->user_id !== Auth::id() && !Auth::user()->is_admin) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json($ticket);
    }

    // Update ticket (e.g., change status)
// Update ticket (complete / escalate / status changes)
public function update(Request $request, $id)
{
    $ticket = Ticket::findOrFail($id);

    $validated = $request->validate([
        'status'       => 'nullable|in:open,in_progress,closed,completed,escalated',
        'description'  => 'nullable|string',
        'assigned_to'  => 'nullable|exists:users,id',
    ]);

    // If assigning a staff member, ensure they are ICT staff
    if (!empty($validated['assigned_to'])) {
        $staff = \App\Models\User::find($validated['assigned_to']);
        if (!$staff || $staff->role !== 'ict_staff') {
            return response()->json(['error' => 'Invalid staff assignment'], 422);
        }
    }

    // ✅ ICT staff actions
    if ($request->action === 'complete') {
        $ticket->status = 'completed';
    } elseif ($request->action === 'escalate') {
        $ticket->status = 'escalated';
    } else {
        $ticket->fill($validated);
    }

    $ticket->save();

    return response()->json([
        'message' => 'Ticket updated successfully',
        'ticket'  => $ticket->load(['user', 'assignedStaff']),
    ]);
}



    // Delete ticket
    public function destroy($id)
    {
        $ticket = Ticket::findOrFail($id);

        // ✅ Ensure only owner or admin can delete
        if ($ticket->user_id !== Auth::id() && !Auth::user()->is_admin) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $ticket->delete();

        return response()->json(['message' => 'Ticket deleted successfully']);
    }
}
