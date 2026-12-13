<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DeliveryZone extends Model { protected $fillable = ['name','charge','is_active','country']; protected $casts = ['charge' => 'integer','is_active' => 'boolean'];

    public function serves(string $country): bool
    {
        if ($this->country) return $this->country === $country;
        return !static::where('country', $country)->where('is_active', true)->exists();
    }
}
