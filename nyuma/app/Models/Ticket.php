<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Ticket extends Model
{
    use HasFactory;

     const STATUS_OPEN = 'open';
     const STATUS_IN_PROGRESS = 'in_progress';
     const STATUS_CLOSED = 'closed';

    protected $fillable = [
        'user_id',
        'name',
        'department',
        'phone_number',
        'room_number',
        'description',
        'status', // 🔗 link to the logged in user
        'assigned_to',
    ];

    /**
     * Each ticket belongs to a user
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }
     public function assignedStaff()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }
}
