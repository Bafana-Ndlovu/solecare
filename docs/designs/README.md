# SoleCare designs (Stitch)

These are the screen designs made in Google Stitch from PRD v0.1 and reviewed before PRD v0.5 (see `docs/PRD.md`, change log).
The built screens in `app/` follow these designs, with the fixes listed in the PRD v0.5 change log.

Each design is exported from Stitch (`screen.png` from each export zip) as a PNG and named after its PRD screen code, so it can be compared with the matching file in `app/`.

| Code | Screen | Design file | Built in |
|---|---|---|---|
| S1 | Welcome | `S1-welcome.png` | `app/(auth)/welcome.tsx` |
| S2 | Sign Up | `S2-sign-up.png` | `app/(auth)/sign-up.tsx` |
| S3 | Log In | `S3-log-in.png` | `app/(auth)/log-in.tsx` |
| S4 | Forgot Password | `S4-forgot-password.png` | `app/(auth)/forgot-password.tsx`, `app/reset-password.tsx` |
| S5 | My Orders (customer home) | `S5-my-orders.png` | `app/(tabs)/orders.tsx` |
| S6 | Book Pickup | `S6-book-pickup.png` | `app/book.tsx` |
| S7 | Order Details | `S7-order-details.png` | `app/order/[id].tsx` |
| S8 | Profile | `S8-profile.png` | `app/(tabs)/profile.tsx` |
| S9 | Jobs (runner home) | `S9-jobs.png` | `app/(tabs)/jobs.tsx` |
| S10 | Job Details | `S10-job-details.png` (revised: prices and EFT reference); first version in `S10-job-details-v1.png` | `app/job/[id]/index.tsx` |
| S11 | Capture Photos | `S11-capture-photos.png` | `app/job/[id]/capture.tsx` |
| M1 | Delete Account | `M1-delete-account.png` | `components/modals.tsx` |
| M2 | Cancel Order | `M2-cancel-order.png` | `components/modals.tsx` |
| M3 | Report a Problem | `M3-report-problem.png` | `components/modals.tsx` |
| M4 | Rate Service | `M4-rate-service.png` | `components/modals.tsx` |
| M5 | Confirm Delivery | `M5-confirm-delivery.png` | `components/modals.tsx` |
| M6 | Photo Viewer | `M6-photo-viewer.png` | `components/modals.tsx` |

The colours, type and components are in `style-guide.png`.

## Differences between design and build

Changes made on purpose after the design review (PRD v0.5):

- S6: date chips have sub-labels and there is a pair counter.
- S7: report and rating cards added; EFT bank details shown (BR18).
- S8: Runner chip shown for runner accounts.
- S9: lists only jobs that need action.
- M2 and M5: "too late" and "not paid" guard states added.
- M6: shows the note under a Damage photo.
