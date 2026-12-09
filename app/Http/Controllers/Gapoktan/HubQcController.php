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

class HubQcController extends Controller
{
    public function qc(Request $request, PreOrder $order): RedirectResponse
    {
        $validated = $request->validate([
            'gross_weight_kg' => ['nullable', 'numeric', 'decimal:0,2', 'gte:0'],
            'grade_a_weight_kg' => ['required', 'numeric', 'decimal:0,2', 'gte:0'],
            'grade_b_weight_kg' => ['nullable', 'numeric', 'decimal:0,2', 'gte:0'],
            'reject_weight_kg' => ['nullable', 'numeric', 'decimal:0,2', 'gte:0'],
            'qc_photo' => ['required_without_all:qc_photo_url,photo', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'qc_photo_url' => ['required_without_all:qc_photo,photo', 'nullable'],
            'photo' => ['required_without_all:qc_photo,qc_photo_url', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'inspection_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $gradeA = round((float) $validated['grade_a_weight_kg'], 2);
        $quantity = round((float) $order->quantity_kg, 2);

        if ($gradeA < $quantity) {
            throw ValidationException::withMessages([
                'grade_a_weight_kg' => 'Berat Grade A minimal harus sama dengan jumlah pesanan.',
            ]);
        }

        $photo = $this->resolvePhoto($request, ['qc_photo', 'qc_photo_url', 'photo']);

        if ($photo === null) {
            throw ValidationException::withMessages([
                'qc_photo' => 'Foto timbangan wajib diunggah.',
            ]);
        }

        $photoUrl = $photo instanceof UploadedFile
            ? Storage::disk('public')->url($photo->store('hub-qc', 'public'))
            : $photo;

        DB::transaction(function () use ($order, $validated, $gradeA, $quantity, $photoUrl, $request): void {
            $grossWeight = round((float) ($validated['gross_weight_kg'] ?? $quantity), 2);
            $gradeB = round((float) ($validated['grade_b_weight_kg'] ?? 0), 2);
            $reject = round((float) ($validated['reject_weight_kg'] ?? 0), 2);

            $order->hubQcReport()->create([
                'inspector_user_id' => $request->user()->getKey(),
                'gross_weight_kg' => number_format($grossWeight, 2, '.', ''),
                'grade_a_weight_kg' => number_format($gradeA, 2, '.', ''),
                'grade_b_weight_kg' => number_format($gradeB, 2, '.', ''),
                'reject_weight_kg' => number_format($reject, 2, '.', ''),
                'qc_photo_url' => $photoUrl,
                'inspection_notes' => $validated['inspection_notes'] ?? null,
                'inspected_at' => now(),
            ]);

            $order->update(['status' => 'QC_VERIFIED']);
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
