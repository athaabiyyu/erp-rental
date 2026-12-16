import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatRupiah } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { AssignmentFormDialog } from "@/features/fleet/assignment-form-dialog";
import { AssignmentTable } from "@/features/fleet/assignment-table";
import { FleetTabs, ListPager, MonthNav } from "@/features/fleet/fleet-nav";
import { parseFleetParams, type FleetParams } from "@/features/fleet/params";
import { getAssignmentFormOptions, getSchedule, listAssignments } from "@/features/fleet/queries";
import { ReminderTable } from "@/features/fleet/reminder-table";
import { ScheduleGrid } from "@/features/fleet/schedule-grid";
import { ServiceFormDialog } from "@/features/fleet/service-form-dialog";
import { ServiceTable } from "@/features/fleet/service-table";
import { getReminders, getServiceFormOptions, listServices } from "@/features/fleet/service-queries";

type AssignmentOptions = Awaited<ReturnType<typeof getAssignmentFormOptions>>;
type ServiceOptions = Awaited<ReturnType<typeof getServiceFormOptions>>;

export default async function FleetPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const params = parseFleetParams(await searchParams);

  const isAssignmentView = params.view === "kendaraan" || params.view === "driver" || params.view === "daftar";
  const assignmentOptions = isAssignmentView ? await getAssignmentFormOptions() : null;
  const serviceOptions = params.view === "servis" ? await getServiceFormOptions() : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Armada</h1>
          <p className="text-sm text-muted-foreground">
            Penugasan, servis, dan pengingat dokumen kendaraan. Jadwal yang bentrok ditolak otomatis.
          </p>
        </div>
        {assignmentOptions && (
          <AssignmentFormDialog
            bookings={assignmentOptions.bookings}
            vehicles={assignmentOptions.vehicles}
            drivers={assignmentOptions.drivers}
          >
            <Button>
              <Plus className="h-4 w-4" />
              Tambah Penugasan
            </Button>
          </AssignmentFormDialog>
        )}
        {serviceOptions && (
          <ServiceFormDialog
            vehicles={serviceOptions.vehicles}
            vendors={serviceOptions.vendors}
            defaultVehicleId={params.vehicle}
          >
            <Button>
              <Plus className="h-4 w-4" />
              Tambah Servis
            </Button>
          </ServiceFormDialog>
        )}
      </div>

      <FleetTabs params={params} />

      <Card className="overflow-hidden">
        {params.view === "servis" && serviceOptions ? (
          <ServisView params={params} options={serviceOptions} />
        ) : params.view === "pengingat" ? (
          <PengingatView />
        ) : params.view === "daftar" && assignmentOptions ? (
          <DaftarView params={params} options={assignmentOptions} />
        ) : (
          <JadwalView params={params} />
        )}
      </Card>
    </div>
  );
}

async function JadwalView({ params }: { params: FleetParams }) {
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

async function DaftarView({ params, options }: { params: FleetParams; options: AssignmentOptions }) {
  const { items, totalPages } = await listAssignments(params.page);
  return (
    <>
      <AssignmentTable items={items} bookings={options.bookings} vehicles={options.vehicles} drivers={options.drivers} />
      <ListPager params={params} totalPages={totalPages} />
    </>
  );
}

async function ServisView({ params, options }: { params: FleetParams; options: ServiceOptions }) {
  const { items, totalCost, totalPages } = await listServices({ vehicleId: params.vehicle, page: params.page });
  const filtered = options.vehicles.find((v) => v.id === params.vehicle);

  return (
    <>
      <form method="get" action="/fleet" className="flex flex-wrap items-end gap-2 border-b p-3">
        <input type="hidden" name="view" value="servis" />
        <div>
          <label htmlFor="kendaraan" className="mb-1 block text-xs text-muted-foreground">
            Kendaraan
          </label>
          <select
            id="kendaraan"
            name="kendaraan"
            defaultValue={params.vehicle}
            className="h-9 rounded-md border bg-white px-3 text-sm"
          >
            <option value="">Semua kendaraan</option>
            {options.vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline" size="sm">
          Terapkan
        </Button>
      </form>

      <p className="border-b p-3 text-sm">
        Total biaya perawatan{filtered ? ` ${filtered.label}` : " semua kendaraan"}:{" "}
        <span className="font-semibold">{formatRupiah(totalCost)}</span>
      </p>

      <ServiceTable
        items={items}
        vehicles={options.vehicles}
        vendors={options.vendors}
        hasFilter={params.vehicle !== ""}
      />
      <ListPager params={params} totalPages={totalPages} />
    </>
  );
}

async function PengingatView() {
  const items = await getReminders();
  return <ReminderTable items={items} />;
}