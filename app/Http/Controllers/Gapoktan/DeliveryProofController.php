<?php

namespace App\Http\Controllers\Gapoktan;

use App\Http\Controllers\Controller;
use App\Models\PreOrder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class DeliveryProofController extends Controller
{
    public function inTransit(PreOrder $order): RedirectResponse
    {
        $order->update(['status' => 'IN_TRANSIT']);

        return back();
    }

    public function deliver(Request $request, PreOrder $order): RedirectResponse
    {
        $validated = $request->validate([
            'courier_name' => ['required', 'string', 'max:255'],
            'recipient_name' => ['required', 'string', 'max:255'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'pod_photo' => ['required_without_all:pod_photo_url,photo', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'pod_photo_url' => ['required_without_all:pod_photo,photo', 'nullable'],
            'photo' => ['required_without_all:pod_photo,pod_photo_url', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $photo = $this->resolvePhoto($request, ['pod_photo', 'pod_photo_url', 'photo']);

        if ($photo === null) {
            throw ValidationException::withMessages([
                'pod_photo' => 'Foto POD wajib diunggah.',
            ]);
        }

        $photoUrl = $photo instanceof UploadedFile
            ? Storage::disk('public')->url($photo->store('delivery-pod', 'public'))
            : $photo;

        DB::transaction(function () use ($order, $validated, $photoUrl): void {
            $order->deliveryProof()->create([
                'courier_name' => $validated['courier_name'],
                'recipient_name' => $validated['recipient_name'],
                'pod_photo_url' => $photoUrl,
                'latitude' => number_format((float) $validated['latitude'], 8, '.', ''),
                'longitude' => number_format((float) $validated['longitude'], 8, '.', ''),
                'received_at' => now(),
            ]);

            $order->update([
                'delivered_at' => now(),
                'status' => 'DELIVERED',
            ]);
        });

        return back();
    }

    /** @param array<int, string> $keys */
    private function resolvePhoto(Request $request, array $keys): UploadedFile|string|null
    {
        foreach ($keys as $key) {
            $value = $request->file($key) ?? $request->input($key);

            if ($value !== null && $value !== '') {
                return $value instanceof UploadedFile ? $value : (string) $value;
            }
        }

        return null;
    }
}
