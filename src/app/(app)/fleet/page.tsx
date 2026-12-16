import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/session";
import { AssignmentFormDialog } from "@/features/fleet/assignment-form-dialog";
import { AssignmentTable } from "@/features/fleet/assignment-table";
import { FleetTabs, ListPager, MonthNav } from "@/features/fleet/fleet-nav";
import { parseFleetParams } from "@/features/fleet/params";
import { getAssignmentFormOptions, getSchedule, listAssignments } from "@/features/fleet/queries";
import { ScheduleGrid } from "@/features/fleet/schedule-grid";

export default async function FleetPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const params = parseFleetParams(await searchParams);
  const options = await getAssignmentFormOptions();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Armada</h1>
          <p className="text-sm text-muted-foreground">
            Penugasan kendaraan dan driver per booking. Jadwal yang bentrok ditolak otomatis.
          </p>
        </div>
        <AssignmentFormDialog bookings={options.bookings} vehicles={options.vehicles} drivers={options.drivers}>
          <Button>
            <Plus className="h-4 w-4" />
            Tambah Penugasan
          </Button>
        </AssignmentFormDialog>
      </div>

      <FleetTabs params={params} />

      <Card className="overflow-hidden">
        {params.view === "daftar" ? (
          <DaftarView params={params} options={options} />
        ) : (
          <JadwalView params={params} />
        )}
      </Card>
    </div>
  );
}

async function JadwalView({ params }: { params: ReturnType<typeof parseFleetParams> }) {
  const view = params.view === "driver" ? "driver" : "kendaraan";
  const { days, resources } = await getSchedule(view, params.month);
  return (
    <>
      <MonthNav params={params} />
      <ScheduleGrid
        days={days}
        resources={resources}
        emptyText={view === "driver" ? "Belum ada driver aktif." : "Belum ada kendaraan."}
      />
    </>
  );
}

async function DaftarView({
  params,
  options,
}: {
  params: ReturnType<typeof parseFleetParams>;
  options: Awaited<ReturnType<typeof getAssignmentFormOptions>>;
}) {
  const { items, totalPages } = await listAssignments(params.page);
  return (
    <>
      <AssignmentTable
        items={items}
        bookings={options.bookings}
        vehicles={options.vehicles}
        drivers={options.drivers}
      />
      <ListPager params={params} totalPages={totalPages} />
    </>
  );
}