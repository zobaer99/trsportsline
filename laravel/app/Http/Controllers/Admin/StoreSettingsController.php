<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DeliveryZone;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StoreSettingsController extends Controller
{
    public function index(): JsonResponse
    {
        $settings = StoreSetting::all()->mapWithKeys(fn ($setting) => [$setting->key => $setting->is_secret && $setting->value ? '********' : $setting->value]);
        return response()->json(['settings' => $settings,'delivery_zones' => DeliveryZone::orderBy('id')->get()]);
    }
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate(['settings' => ['sometimes','array'],'settings.*' => ['nullable','string','max:10000'],'delivery_zones' => ['sometimes','array'],'delivery_zones.*.name' => ['required_with:delivery_zones','string','max:80'],'delivery_zones.*.charge' => ['required_with:delivery_zones','integer','min:0'],'delivery_zones.*.is_active' => ['sometimes','boolean'],'delivery_zones.*.id' => ['nullable','integer'],'delivery_zones.*.country' => ['nullable','string','size:2','alpha']]);
        DB::transaction(function () use ($data) {
            foreach ($data['settings'] ?? [] as $key => $value) { $setting = StoreSetting::where('key', $key)->firstOrFail(); if ($setting->is_secret && $value === '********') continue; $setting->update(['value' => $value]); }
            if (isset($data['delivery_zones'])) {
                $kept = [];
                foreach ($data['delivery_zones'] as $row) {
                    // Match by id so a renamed zone is renamed, not copied.
                    $zone = (empty($row['id']) ? null : DeliveryZone::find($row['id'])) ?? DeliveryZone::firstOrNew(['name' => $row['name']]);
                    $zone->fill(['name' => $row['name'], 'charge' => $row['charge'], 'is_active' => $row['is_active'] ?? true]);
                    if (array_key_exists('country', $row)) $zone->country = $row['country'] ? strtoupper($row['country']) : null;
                    $zone->save();
                    $kept[] = $zone->id;
                }
                DeliveryZone::whereNotIn('id', $kept)->delete();
            }
        });
        return $this->index();
    }
}
