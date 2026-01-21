using System.Security.Claims;
using BCrypt.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Siestur.Data;
using Siestur.DTOs.Admin;
using Siestur.Models;
using Siestur.Services.Hubs;

namespace Siestur.Controllers;

[ApiController]
[Route("admin")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly IHubContext<TurnsHub> _turnsHub;
    private readonly IHubContext<WindowsHub> _windowsHub;
    private readonly IHubContext<VideosHub> _videosHub;

    public AdminController(
        ApplicationDbContext db,
        IHubContext<TurnsHub> turnsHub,
        IHubContext<WindowsHub> windowsHub,
        IHubContext<VideosHub> videosHub)
    {
        _db = db;
        _turnsHub = turnsHub;
        _windowsHub = windowsHub;
        _videosHub = videosHub;
    }

    // ====== USERS ======

    [HttpGet("users")]
    public async Task<ActionResult<IEnumerable<UserResponseDto>>> GetUsers()
    {
        var users = await _db.Users.AsNoTracking()
            .Select(u => new UserResponseDto
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                Role = u.Role,
                Active = u.Active,
                CreatedAt = u.CreatedAt
            })
            .ToListAsync();

        return Ok(users);
    }

    [HttpPost("users")]
    public async Task<ActionResult<UserResponseDto>> CreateUser([FromBody] CreateUserDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name) ||
            string.IsNullOrWhiteSpace(dto.Email) ||
            string.IsNullOrWhiteSpace(dto.Password))
            return BadRequest("Faltan datos obligatorios.");

        var email = dto.Email.Trim().ToLower();
        var exists = await _db.Users.AnyAsync(u => u.Email.ToLower() == email);
        if (exists) return Conflict("Ya existe un usuario con ese correo.");

        var user = new User
        {
            Name = dto.Name.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = string.IsNullOrWhiteSpace(dto.Role) ? "Colaborador" : dto.Role.Trim(),
            Active = true,
            CreatedAt = DateTime.UtcNow
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetUsers), new { id = user.Id }, new UserResponseDto
        {
            Id = user.Id,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role,
            Active = user.Active,
            CreatedAt = user.CreatedAt
        });
    }

    [HttpPut("users/{id:guid}")]
    public async Task<ActionResult<UserResponseDto>> UpdateUser([FromRoute] Guid id, [FromBody] UpdateUserDto dto)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return NotFound();

        if (!string.IsNullOrWhiteSpace(dto.Name)) user.Name = dto.Name.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Email))
        {
            var email = dto.Email.Trim().ToLower();
            var exists = await _db.Users.AnyAsync(u => u.Email.ToLower() == email && u.Id != id);
            if (exists) return Conflict("Ya existe otro usuario con ese correo.");
            user.Email = email;
        }
        if (!string.IsNullOrWhiteSpace(dto.Role)) user.Role = dto.Role.Trim();
        if (dto.Active.HasValue) user.Active = dto.Active.Value;
        if (!string.IsNullOrWhiteSpace(dto.NewPassword)) user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);

        await _db.SaveChangesAsync();

        return Ok(new UserResponseDto
        {
            Id = user.Id,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role,
            Active = user.Active,
            CreatedAt = user.CreatedAt
        });
    }

    [HttpDelete("users/{id:guid}")]
    public async Task<IActionResult> DeleteUser([FromRoute] Guid id)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return NotFound();
        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // ====== WINDOWS ======

    [HttpGet("windows")]
    public async Task<ActionResult<IEnumerable<WindowResponseDto>>> GetWindows()
    {
        var list = await _db.Windows.AsNoTracking()
            .OrderBy(w => w.Number)
            .Select(w => new WindowResponseDto { Id = w.Id, Number = w.Number, Active = w.Active })
            .ToListAsync();
        return Ok(list);
    }

    [HttpPost("windows")]
    public async Task<ActionResult<WindowResponseDto>> CreateWindow([FromBody] CreateWindowDto dto)
    {
        if (dto.Number <= 0) return BadRequest("El número de ventanilla debe ser > 0.");

        var exists = await _db.Windows.AnyAsync(w => w.Number == dto.Number);
        if (exists) return Conflict("Ya existe una ventanilla con ese número.");

        var win = new Window { Number = dto.Number, Active = true };
        _db.Windows.Add(win);
        await _db.SaveChangesAsync();

        // Notificar cambios a paneles
        await _windowsHub.Clients.All.SendAsync("windows:updated");

        return CreatedAtAction(nameof(GetWindows), new { id = win.Id },
            new WindowResponseDto { Id = win.Id, Number = win.Number, Active = win.Active });
    }

    [HttpPut("windows/{id:guid}")]
    public async Task<ActionResult<WindowResponseDto>> UpdateWindow([FromRoute] Guid id, [FromBody] UpdateWindowDto dto)
    {
        var win = await _db.Windows.FirstOrDefaultAsync(w => w.Id == id);
        if (win is null) return NotFound();

        if (dto.Number.HasValue)
        {
            if (dto.Number <= 0) return BadRequest("El número de ventanilla debe ser > 0.");
            var exists = await _db.Windows.AnyAsync(w => w.Number == dto.Number && w.Id != id);
            if (exists) return Conflict("Ya existe otra ventanilla con ese número.");
            win.Number = dto.Number.Value;
        }
        if (dto.Active.HasValue) win.Active = dto.Active.Value;

        await _db.SaveChangesAsync();
        await _windowsHub.Clients.All.SendAsync("windows:updated");

        return Ok(new WindowResponseDto { Id = win.Id, Number = win.Number, Active = win.Active });
    }

    [HttpDelete("windows/{id:guid}")]
    public async Task<IActionResult> DeleteWindow([FromRoute] Guid id)
    {
        var win = await _db.Windows.FirstOrDefaultAsync(w => w.Id == id);
        if (win is null) return NotFound();

        _db.Windows.Remove(win);
        await _db.SaveChangesAsync();
        await _windowsHub.Clients.All.SendAsync("windows:updated");
        return NoContent();
    }

    // ====== VIDEOS (cola de TV) ======

    [HttpGet("videos")]
    public async Task<ActionResult<IEnumerable<VideoResponseDto>>> GetVideos()
    {
        var vids = await _db.Videos.AsNoTracking()
            .OrderBy(v => v.Position)
            .Select(v => new VideoResponseDto { Id = v.Id, Url = v.Url, Position = v.Position })
            .ToListAsync();
        return Ok(vids);
    }

    [HttpPost("videos")]
    public async Task<ActionResult<VideoResponseDto>> CreateVideo([FromBody] CreateVideoDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Url)) return BadRequest("Url requerida.");

        int position;
        if (dto.Position.HasValue)
        {
            position = Math.Max(0, dto.Position.Value);
            // desplazar elementos que tengan posición >= position
            var toShift = await _db.Videos.Where(v => v.Position >= position).ToListAsync();
            foreach (var v in toShift) v.Position++;
        }
        else
        {
            position = (await _db.Videos.MaxAsync(v => (int?)v.Position)) ?? -1;
            position += 1;
        }

        var video = new Video { Url = dto.Url.Trim(), Position = position };
        _db.Videos.Add(video);
        await _db.SaveChangesAsync();

        await _videosHub.Clients.All.SendAsync("videos:updated");

        return CreatedAtAction(nameof(GetVideos), new { id = video.Id },
            new VideoResponseDto { Id = video.Id, Url = video.Url, Position = video.Position });
    }

    [HttpPut("videos/{id:guid}")]
    public async Task<ActionResult<VideoResponseDto>> UpdateVideo([FromRoute] Guid id, [FromBody] UpdateVideoDto dto)
    {
        var v = await _db.Videos.FirstOrDefaultAsync(x => x.Id == id);
        if (v is null) return NotFound();

        if (!string.IsNullOrWhiteSpace(dto.Url)) v.Url = dto.Url.Trim();

        if (dto.Position.HasValue && dto.Position.Value != v.Position)
        {
            var newPos = Math.Max(0, dto.Position.Value);
            // reordenar: liberar antigua y colocar nueva
            if (newPos > v.Position)
            {
                var toShiftDown = await _db.Videos
                    .Where(x => x.Position > v.Position && x.Position <= newPos && x.Id != v.Id)
                    .ToListAsync();
                foreach (var x in toShiftDown) x.Position--;
            }
            else
            {
                var toShiftUp = await _db.Videos
                    .Where(x => x.Position >= newPos && x.Position < v.Position && x.Id != v.Id)
                    .ToListAsync();
                foreach (var x in toShiftUp) x.Position++;
            }
            v.Position = newPos;
        }

        await _db.SaveChangesAsync();
        await _videosHub.Clients.All.SendAsync("videos:updated");

        return Ok(new VideoResponseDto { Id = v.Id, Url = v.Url, Position = v.Position });
    }

    [HttpDelete("videos/{id:guid}")]
    public async Task<IActionResult> DeleteVideo([FromRoute] Guid id)
    {
        var v = await _db.Videos.FirstOrDefaultAsync(x => x.Id == id);
        if (v is null) return NotFound();

        var oldPos = v.Position;
        _db.Videos.Remove(v);

        // compactar posiciones
        var toShift = await _db.Videos.Where(x => x.Position > oldPos).ToListAsync();
        foreach (var x in toShift) x.Position--;

        await _db.SaveChangesAsync();
        await _videosHub.Clients.All.SendAsync("videos:updated");

        return NoContent();
    }

    // ====== RESET DIARIO ======
    // Requerimiento: iniciar en 00 y que las ventanillas no tengan asignaciones del día anterior.
    // Además, confirmación destructiva con texto exacto.
    // (Se recomienda también cortar WorkerSessions abiertas y reiniciar el contador del día)
    [HttpPost("reset-day")]
    public async Task<IActionResult> ResetDay([FromBody] ResetDayRequestDto dto)
    {
        if (dto?.Confirmation?.Trim() != "Estoy seguro de borrar los turnos.")
            return BadRequest("Debe escribir exactamente: Estoy seguro de borrar los turnos.");

        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        // Reiniciar contador del día
        var settings = await _db.Settings.AsNoTracking().FirstOrDefaultAsync();
        var startDefault = settings?.StartNumberDefault ??
            int.Parse(Environment.GetEnvironmentVariable("Siestur__StartNumberDefault") ?? "0");

        var dc = await _db.DayCounters.FirstOrDefaultAsync(x => x.ServiceDate == today);
        if (dc is null)
        {
            _db.DayCounters.Add(new DayCounter { ServiceDate = today, NextNumber = startDefault });
        }
        else
        {
            dc.NextNumber = startDefault;
        }

        // Cerrar sesiones activas
        var openSessions = await _db.WorkerSessions.Where(ws => ws.EndedAt == null).ToListAsync();
        foreach (var s in openSessions) s.EndedAt = DateTime.UtcNow;

        // === VOLCAR TURNOS A TurnFacts antes de borrar ===
        var toDelete = await _db.Turns
            .Where(t => DateOnly.FromDateTime(t.CreatedAt) == today)
            .Include(t => t.Window)
            .ToListAsync();

        var facts = new List<TurnFact>();
        foreach (var t in toDelete)
        {
            int? diff(DateTime? a, DateTime? b) => (a.HasValue && b.HasValue) ? (int?)(a.Value - b.Value).TotalSeconds : null;

            facts.Add(new TurnFact
            {
                ServiceDate = DateOnly.FromDateTime(t.CreatedAt),
                Number = t.Number,
                Kind = t.Kind ?? "NORMAL",
                FinalStatus = t.Status,
                WindowNumber = t.Window?.Number,
                OperatorUserId = t.CompletedByUserId ?? t.ServedByUserId ?? t.CalledByUserId,

                CreatedAt = t.CreatedAt,
                CalledAt = t.CalledAt,
                ServedAt = t.ServedAt,
                CompletedAt = t.CompletedAt,
                SkippedAt = t.SkippedAt,

                WaitToCallSec = diff(t.CalledAt, t.CreatedAt),
                CallToServeSec = diff(t.ServedAt, t.CalledAt),
                ServeToCompleteSec = diff(t.CompletedAt, t.ServedAt),
                TotalLeadTimeSec = diff(t.CompletedAt ?? t.ServedAt ?? t.CalledAt, t.CreatedAt)
            });
        }

        if (facts.Count > 0)
        {
            _db.TurnFacts.AddRange(facts);
        }
        // === Calcular y guardar OperatorDailyFacts ===
        if (facts.Any())
        {
            var byOp = facts
                .Where(f => f.OperatorUserId.HasValue)
                .GroupBy(f => f.OperatorUserId!.Value)
                .Select(g => new OperatorDailyFact
                {
                    ServiceDate = today,
                    OperatorUserId = g.Key,
                    ServedCount = g.Count(x => x.FinalStatus == "DONE"),
                    AvgServeToCompleteSec = g.Where(x => x.ServeToCompleteSec.HasValue).Any()
                        ? g.Average(x => (double?)x.ServeToCompleteSec) : null,
                    AvgTotalLeadTimeSec = g.Where(x => x.TotalLeadTimeSec.HasValue).Any()
                        ? g.Average(x => (double?)x.TotalLeadTimeSec) : null,
                    WindowMin = g.Min(x => x.WindowNumber),
                    WindowMax = g.Max(x => x.WindowNumber)
                });

            if (byOp.Any())
                _db.OperatorDailyFacts.AddRange(byOp);
        }


        // Borrar turnos del día
        _db.Turns.RemoveRange(toDelete);

        // Purgar stats más antiguos de 7 días
        var limitDate = today.AddDays(-7);
        var oldFacts = await _db.TurnFacts.Where(f => f.ServiceDate < limitDate).ToListAsync();
        if (oldFacts.Count > 0) _db.TurnFacts.RemoveRange(oldFacts);

        await _db.SaveChangesAsync();

        // Notificar a paneles (TV/ventanillas/asignador)
        await _turnsHub.Clients.All.SendAsync("turns:reset");
        await _windowsHub.Clients.All.SendAsync("windows:updated");
        await _videosHub.Clients.All.SendAsync("videos:updated");

        return Ok(new { message = "Día reiniciado con snapshot.", startDefault, turnsArchived = facts.Count });

        // === Calcular y guardar OperatorDailyFacts ===
        if (facts.Any())
        {
            var byOp = facts
                .Where(f => f.OperatorUserId.HasValue)
                .GroupBy(f => f.OperatorUserId!.Value)
                .Select(g => new OperatorDailyFact
                {
                    ServiceDate = today,
                    OperatorUserId = g.Key,
                    ServedCount = g.Count(x => x.FinalStatus == "DONE"),
                    AvgServeToCompleteSec = g.Where(x => x.ServeToCompleteSec.HasValue).Any()
                        ? g.Average(x => (double?)x.ServeToCompleteSec) : null,
                    AvgTotalLeadTimeSec = g.Where(x => x.TotalLeadTimeSec.HasValue).Any()
                        ? g.Average(x => (double?)x.TotalLeadTimeSec) : null,
                    WindowMin = g.Min(x => x.WindowNumber),
                    WindowMax = g.Max(x => x.WindowNumber)
                });

            if (byOp.Any())
                _db.OperatorDailyFacts.AddRange(byOp);
        }
    }

}
// Controllers/AuthController.cs
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Siestur.Data;
using Siestur.DTOs.Auth;
using Siestur.Services;
using BCrypt.Net;
using Siestur.DTOs.Admin; // si reutilizas UserResponseDto, o usa AuthUserDto (ya definido)
using Siestur.DTOs.Auth;
using Siestur.Models;

namespace Siestur.Controllers;

[ApiController]
[Route("auth")]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly ITokenService _tokenService;

    public AuthController(ApplicationDbContext db, ITokenService tokenService)
    {
        _db = db;
        _tokenService = tokenService;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginRequestDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
            return Unauthorized("Credenciales inválidas.");

        var email = dto.Email.Trim().ToLower();
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email.ToLower() == email && u.Active);

        if (user is null)
            return Unauthorized("Credenciales inválidas.");

        var ok = BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash);
        if (!ok)
            return Unauthorized("Credenciales inválidas.");

        var (token, expiresAt) = _tokenService.BuildToken(user);

        return Ok(new AuthResponseDto
        {
            Token = token,
            ExpiresAt = expiresAt,
            User = new AuthUserDto
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role
            }
        });
    }
    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<AuthUserDto>> Me()
    {
        var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(userIdStr, out var userId)) return Unauthorized();

        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId && u.Active);
        if (user is null) return Unauthorized();

        return Ok(new AuthUserDto
        {
            Id = user.Id,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role
        });
    }

    [HttpPost("admin-register")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponseDto>> AdminRegister([FromBody] AdminRegisterRequestDto dto)
    {
        // 1) Validar llave de registro
        var regKey = Environment.GetEnvironmentVariable("Admin__RegisterKey");
        if (string.IsNullOrWhiteSpace(regKey) ||
            !string.Equals(regKey, dto.RegisterKey?.Trim(), StringComparison.Ordinal))
            return Unauthorized("RegisterKey inválida.");

        // 2) Validaciones básicas
        if (string.IsNullOrWhiteSpace(dto.Name) ||
            string.IsNullOrWhiteSpace(dto.Email) ||
            string.IsNullOrWhiteSpace(dto.Password))
            return BadRequest("Faltan campos obligatorios (Name, Email, Password).");

        var email = dto.Email.Trim().ToLower();
        var exists = await _db.Users.AnyAsync(u => u.Email.ToLower() == email);
        if (exists) return Conflict("Ya existe un usuario con ese correo.");

        // 3) Crear Admin
        var user = new User
        {
            Name = dto.Name.Trim(),
            Email = email,
            Role = "Admin",
            Active = true,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password)
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        // 4) Emitir JWT
        var (token, expiresAt) = _tokenService.BuildToken(user);

        return Ok(new AuthResponseDto
        {
            Token = token,
            ExpiresAt = expiresAt,
            User = new AuthUserDto
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role
            }
        });
    }
}
// Controllers/PublicBoardController.cs  (V2)
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Siestur.Data;
using Siestur.DTOs.Public;

namespace Siestur.Controllers;

[ApiController]
[Route("public")]
public class PublicBoardController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    public PublicBoardController(ApplicationDbContext db) => _db = db;

    // GET /public/board?key=xxxxx&upcoming=10
    [HttpGet("board")]
    [AllowAnonymous]
    public async Task<ActionResult<BoardResponseDto>> Board([FromQuery] string key, [FromQuery] int upcoming = 10)
    {
        if (string.IsNullOrWhiteSpace(key)) return Unauthorized("Missing key.");

        // === Validar llave ===
        var settings = await _db.Settings.AsNoTracking().FirstOrDefaultAsync();
        var tvKeyDb = settings?.TvPublicKey;
        var tvKeyEnv = Environment.GetEnvironmentVariable("Siestur__TvPublicKey");
        var validKey = tvKeyDb ?? tvKeyEnv;
        if (string.IsNullOrWhiteSpace(validKey) || !string.Equals(validKey, key, StringComparison.Ordinal))
            return Unauthorized("Invalid key.");

        upcoming = Math.Clamp(upcoming, 1, 50);

        // === Ventanillas activas (ordenadas) ===
        var windows = await _db.Windows.AsNoTracking()
            .Where(w => w.Active)
            .OrderBy(w => w.Number)
            .ToListAsync();

        // Último turno CALLED/SERVING por ventanilla (turno visible en TV)  (V1 ya lo hacías)
        var nowByWin = await _db.Turns.AsNoTracking()
            .Where(t => t.WindowId != null && (t.Status == "CALLED" || t.Status == "SERVING"))
            .GroupBy(t => t.WindowId)
            .Select(g => g.OrderByDescending(x => x.CalledAt).First())
            .ToListAsync();

        var mapWinIdToTurn = nowByWin.ToDictionary(x => x.WindowId!.Value, x => x);

        var winDtos = windows.Select(w =>
        {
            if (mapWinIdToTurn.TryGetValue(w.Id, out var t))
            {
                return new BoardWindowDto
                {
                    WindowNumber = w.Number,
                    CurrentTurn = t.Number,
                    Status = t.Status,
                    Kind = t.Kind // <-- NUEVO: expone el tipo del turno actual (para chip ♿)
                };
            }
            return new BoardWindowDto { WindowNumber = w.Number, CurrentTurn = null, Status = null, Kind = null };
        }).ToList();

        // === Próximos turnos (V2): dos listas separadas ===
        // Prioridad: DISABILITY primero (para cola preferencial)
        var upDis = await _db.Turns.AsNoTracking()
            .Where(t => t.Status == "PENDING" && t.Kind == "DISABILITY")
            .OrderBy(t => t.Number).ThenBy(t => t.CreatedAt)
            .Take(upcoming)
            .Select(t => t.Number)
            .ToListAsync();

        var upNorm = await _db.Turns.AsNoTracking()
            .Where(t => t.Status == "PENDING" && t.Kind != "DISABILITY")
            .OrderBy(t => t.Number).ThenBy(t => t.CreatedAt)
            .Take(upcoming)
            .Select(t => t.Number)
            .ToListAsync();

        // V1 (compat): una sola lista, pero priorizando ♿
        var flatCompat = upDis.Concat(upNorm).Take(upcoming).ToList();

        // === Videos (orden por Position) ===
        var videos = await _db.Videos.AsNoTracking()
            .OrderBy(v => v.Position)
            .Select(v => new BoardVideoDto { Id = v.Id, Url = v.Url, Position = v.Position })
            .ToListAsync();

        // No-cache headers para TV
        Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
        Response.Headers.Pragma = "no-cache";
        Response.Headers.Expires = "0";

        return Ok(new BoardResponseDto
        {
            Windows = winDtos,
            Upcoming = flatCompat,          // V1 (deprecado, pero útil para clientes antiguos)
            UpcomingDisability = upDis,               // V2
            UpcomingNormal = upNorm,              // V2
            Videos = videos
        });
    }

    [HttpGet("ping")]
    [AllowAnonymous]
    public IActionResult Ping() => Ok(new { ok = true, at = DateTime.UtcNow });
}
// Controllers/StatsController.cs
using System.Globalization;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Siestur.Data;
using Siestur.Models;
using Siestur.Models.Dto;

namespace Siestur.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")] // Solo admin
public class StatsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public StatsController(ApplicationDbContext db) => _db = db;

    // ==== Helpers internos ===================================================

    private static DateOnly UtcToday() => DateOnly.FromDateTime(DateTime.UtcNow);

    // Proyección común para Turns/TurnFacts
    private class FactRow
    {
        public DateOnly ServiceDate { get; set; }
        public int Number { get; set; }
        public string Kind { get; set; } = "NORMAL";
        public string FinalStatus { get; set; } = "DONE";
        public int? WindowNumber { get; set; }
        public Guid? OperatorUserId { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? CalledAt { get; set; }
        public DateTime? ServedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public DateTime? SkippedAt { get; set; }
        public int? WaitToCallSec { get; set; }
        public int? CallToServeSec { get; set; }
        public int? ServeToCompleteSec { get; set; }
        public int? TotalLeadTimeSec { get; set; }
    }

    private static FactRow TurnToRow(Turn t, int? windowNumber, Guid? operatorUserId)
    {
        var final = (t.Status?.ToUpperInvariant()) switch
        {
            "DONE" => "DONE",
            "SKIPPED" => "SKIPPED",
            _ => t.Status?.ToUpperInvariant() ?? "PENDING"
        };

        int? s(DateTime? a, DateTime? b) =>
            (a.HasValue && b.HasValue) ? (int?)(a.Value - b.Value).TotalSeconds : null;

        var totalLead = t.CompletedAt ?? t.ServedAt ?? t.CalledAt;
        return new FactRow
        {
            ServiceDate = DateOnly.FromDateTime(t.CreatedAt.ToUniversalTime()),
            Number = t.Number,
            Kind = t.Kind ?? "NORMAL",
            FinalStatus = final,
            WindowNumber = windowNumber,
            OperatorUserId = t.CompletedByUserId ?? t.ServedByUserId ?? operatorUserId,
            CreatedAt = t.CreatedAt,
            CalledAt = t.CalledAt,
            ServedAt = t.ServedAt,
            CompletedAt = t.CompletedAt,
            SkippedAt = t.SkippedAt,
            WaitToCallSec = s(t.CalledAt, t.CreatedAt),
            CallToServeSec = s(t.ServedAt, t.CalledAt),
            ServeToCompleteSec = s(t.CompletedAt, t.ServedAt),
            TotalLeadTimeSec = s(totalLead, t.CreatedAt)
        };
    }

    private static double? Avg(IEnumerable<int?> xs)
    {
        var vals = xs.Where(x => x.HasValue).Select(x => (double)x!.Value).ToList();
        return vals.Count == 0 ? null : vals.Average();
    }

    private static DateOnly ParseDateOnly(string s) =>
        DateOnly.ParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture);

    private async Task<List<FactRow>> GetRows(DateOnly from, DateOnly to)
    {
        var rows = new List<FactRow>();

        var facts = await _db.TurnFacts
            .Where(f => f.ServiceDate >= from && f.ServiceDate <= to)
            .Select(f => new FactRow
            {
                ServiceDate = f.ServiceDate,
                Number = f.Number,
                Kind = f.Kind,
                FinalStatus = f.FinalStatus,
                WindowNumber = f.WindowNumber,
                OperatorUserId = f.OperatorUserId,
                CreatedAt = f.CreatedAt,
                CalledAt = f.CalledAt,
                ServedAt = f.ServedAt,
                CompletedAt = f.CompletedAt,
                SkippedAt = f.SkippedAt,
                WaitToCallSec = f.WaitToCallSec,
                CallToServeSec = f.CallToServeSec,
                ServeToCompleteSec = f.ServeToCompleteSec,
                TotalLeadTimeSec = f.TotalLeadTimeSec
            })
            .ToListAsync();

        rows.AddRange(facts);

        var today = UtcToday();
        if (from <= today && today <= to)
        {
            var turnsToday = await _db.Turns
                .Include(t => t.Window)
                .Where(t => DateOnly.FromDateTime(t.CreatedAt.ToUniversalTime()) == today)
                .ToListAsync();

            foreach (var t in turnsToday)
                rows.Add(TurnToRow(t, t.Window?.Number, t.CompletedByUserId ?? t.ServedByUserId));
        }

        return rows;
    }

    private static StatsResponseDto BuildStats(List<FactRow> data, DateOnly from, DateOnly to)
    {
        var resp = new StatsResponseDto();
        var today = UtcToday();

        // Series por día
        resp.Series = data
            .GroupBy(x => x.ServiceDate)
            .Select(g => new DailyStatsPointDto
            {
                Date = g.Key,
                TotalTurns = g.Count(),
                DoneCount = g.Count(x => x.FinalStatus == "DONE"),
                SkippedCount = g.Count(x => x.FinalStatus == "SKIPPED"),
                AvgWaitToCallSec = Avg(g.Select(x => x.WaitToCallSec)),
                AvgCallToServeSec = Avg(g.Select(x => x.CallToServeSec)),
                AvgServeToCompleteSec = Avg(g.Select(x => x.ServeToCompleteSec)),
                AvgTotalLeadTimeSec = Avg(g.Select(x => x.TotalLeadTimeSec)),
                IsToday = (g.Key == today)
            })
            .OrderBy(x => x.Date)
            .ToList();

        // Summary
        resp.Summary.TotalTurns = data.Count;
        resp.Summary.DoneCount = data.Count(x => x.FinalStatus == "DONE");
        resp.Summary.SkippedCount = data.Count(x => x.FinalStatus == "SKIPPED");
        resp.Summary.DisabilityCount = data.Count(x => x.Kind == "DISABILITY");
        resp.Summary.SpecialCount = data.Count(x => x.Kind == "SPECIAL");

        resp.Summary.AvgWaitToCallSec = Avg(data.Select(x => x.WaitToCallSec));
        resp.Summary.AvgCallToServeSec = Avg(data.Select(x => x.CallToServeSec));
        resp.Summary.AvgServeToCompleteSec = Avg(data.Select(x => x.ServeToCompleteSec));
        resp.Summary.AvgTotalLeadTimeSec = Avg(data.Select(x => x.TotalLeadTimeSec));

        // By operator
        resp.ByOperator = data
            .Where(x => x.OperatorUserId.HasValue)
            .GroupBy(x => x.OperatorUserId!.Value)
            .Select(g => new OperatorStatsDto
            {
                OperatorUserId = g.Key,
                OperatorName = null,
                ServedCount = g.Count(x => x.ServedAt.HasValue || x.FinalStatus == "DONE"),
                AvgServeToCompleteSec = Avg(g.Select(x => x.ServeToCompleteSec)),
                AvgTotalLeadTimeSec = Avg(g.Select(x => x.TotalLeadTimeSec))
            })
            .OrderByDescending(x => x.ServedCount)
            .ThenBy(x => x.AvgServeToCompleteSec ?? double.MaxValue)
            .ToList();

        // By window
        resp.ByWindow = data
            .Where(x => x.WindowNumber.HasValue)
            .GroupBy(x => x.WindowNumber!.Value)
            .Select(g => new WindowStatsDto
            {
                WindowNumber = g.Key,
                ServedCount = g.Count(x => x.ServedAt.HasValue || x.FinalStatus == "DONE"),
                AvgServeToCompleteSec = Avg(g.Select(x => x.ServeToCompleteSec)),
                AvgTotalLeadTimeSec = Avg(g.Select(x => x.TotalLeadTimeSec))
            })
            .OrderByDescending(x => x.ServedCount)
            .ThenBy(x => x.AvgServeToCompleteSec ?? double.MaxValue)
            .ToList();

        return resp;
    }

    // ==== ENDPOINTS ==========================================================

    [HttpGet("today")]
    public async Task<ActionResult<StatsResponseDto>> Today()
    {
        var d = UtcToday();
        var rows = await GetRows(d, d);
        var dto = BuildStats(rows, d, d);
        await HydrateOperatorNames(dto);
        return Ok(dto);
    }

    [HttpGet("range")]
    public async Task<ActionResult<StatsResponseDto>> Range([FromQuery] string from, [FromQuery] string to)
    {
        var dFrom = ParseDateOnly(from);
        var dTo = ParseDateOnly(to);
        if (dTo < dFrom) return BadRequest("'to' debe ser >= 'from'.");

        var rows = await GetRows(dFrom, dTo);
        var dto = BuildStats(rows, dFrom, dTo);
        await HydrateOperatorNames(dto);
        return Ok(dto);
    }

    [HttpGet("export")]
    public async Task<IActionResult> Export([FromQuery] string from, [FromQuery] string to)
    {
        var dFrom = ParseDateOnly(from);
        var dTo = ParseDateOnly(to);
        if (dTo < dFrom) return BadRequest("'to' debe ser >= 'from'.");

        var rows = await GetRows(dFrom, dTo);

        var sb = new StringBuilder();
        sb.AppendLine("ServiceDate,Number,Kind,FinalStatus,WindowNumber,OperatorUserId,CreatedAt,CalledAt,ServedAt,CompletedAt,SkippedAt,WaitToCallSec,CallToServeSec,ServeToCompleteSec,TotalLeadTimeSec");
        foreach (var r in rows.OrderBy(r => r.ServiceDate).ThenBy(r => r.Number))
        {
            string dt(DateTime? x) => x.HasValue
                ? x.Value.ToUniversalTime().ToString("o", CultureInfo.InvariantCulture)
                : "";
            sb.AppendLine(string.Join(",", new[]
            {
                r.ServiceDate.ToString("yyyy-MM-dd"),
                r.Number.ToString(),
                r.Kind,
                r.FinalStatus,
                r.WindowNumber?.ToString() ?? "",
                r.OperatorUserId?.ToString() ?? "",
                dt(r.CreatedAt),
                dt(r.CalledAt),
                dt(r.ServedAt),
                dt(r.CompletedAt),
                dt(r.SkippedAt),
                r.WaitToCallSec?.ToString() ?? "",
                r.CallToServeSec?.ToString() ?? "",
                r.ServeToCompleteSec?.ToString() ?? "",
                r.TotalLeadTimeSec?.ToString() ?? ""
            }));
        }

        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"siestur_stats_{from}_{to}.csv");
    }

    [HttpGet("paged")]
    public async Task<ActionResult<StatsResponseDto>> Paged([FromQuery] int page = 0, [FromQuery] int pageSize = 1)
    {
        var today = UtcToday();
        var targetStart = today.AddDays(-page);
        var targetEnd = targetStart.AddDays(-(pageSize - 1));
        if (targetEnd < today.AddDays(-7))
            return BadRequest("Solo se permiten hasta 7 días atrás.");

        var rows = await GetRows(targetEnd, targetStart);
        var dto = BuildStats(rows, targetEnd, targetStart);
        await HydrateOperatorNames(dto);
        return Ok(dto);
    }

    [HttpGet("operators/today")]
    public async Task<ActionResult<IEnumerable<OperatorDailyFactDto>>> OperatorsToday()
    {
        var today = UtcToday();
        var facts = await _db.OperatorDailyFacts.Where(f => f.ServiceDate == today).ToListAsync();

        if (facts.Count == 0)
        {
            var rows = await GetRows(today, today);
            var dto = BuildStats(rows, today, today);
            await HydrateOperatorNames(dto);

            return Ok(dto.ByOperator.Select(o => new OperatorDailyFactDto
            {
                ServiceDate = today,
                OperatorUserId = o.OperatorUserId,
                OperatorName = o.OperatorName,
                ServedCount = o.ServedCount,
                AvgServeToCompleteSec = o.AvgServeToCompleteSec,
                AvgTotalLeadTimeSec = o.AvgTotalLeadTimeSec
            }));
        }

        var ids = facts.Select(f => f.OperatorUserId).Distinct().ToList();
        var map = await _db.Users
            .Where(u => ids.Contains(u.Id))
            .Select(u => new { u.Id, u.Name, u.Email })
            .ToDictionaryAsync(x => x.Id, x => x.Name ?? x.Email ?? x.Id.ToString());

        return Ok(facts.Select(f => new OperatorDailyFactDto
        {
            ServiceDate = f.ServiceDate,
            OperatorUserId = f.OperatorUserId,
            OperatorName = map.TryGetValue(f.OperatorUserId, out var name) ? name : null,
            ServedCount = f.ServedCount,
            AvgServeToCompleteSec = f.AvgServeToCompleteSec,
            AvgTotalLeadTimeSec = f.AvgTotalLeadTimeSec,
            WindowMin = f.WindowMin,
            WindowMax = f.WindowMax
        }));
    }

    [HttpGet("operators/range")]
    public async Task<ActionResult<IEnumerable<OperatorDailyFactDto>>> OperatorsRange([FromQuery] string from, [FromQuery] string to)
    {
        var dFrom = ParseDateOnly(from);
        var dTo = ParseDateOnly(to);
        if (dTo < dFrom) return BadRequest("'to' debe ser >= 'from'.");
        if (dFrom < UtcToday().AddDays(-7)) return BadRequest("Máx 7 días hacia atrás.");

        var facts = await _db.OperatorDailyFacts
            .Where(f => f.ServiceDate >= dFrom && f.ServiceDate <= dTo)
            .OrderBy(f => f.ServiceDate)
            .ToListAsync();

        var ids = facts.Select(f => f.OperatorUserId).Distinct().ToList();
        var map = await _db.Users
            .Where(u => ids.Contains(u.Id))
            .Select(u => new { u.Id, u.Name, u.Email })
            .ToDictionaryAsync(x => x.Id, x => x.Name ?? x.Email ?? x.Id.ToString());

        return Ok(facts.Select(f => new OperatorDailyFactDto
        {
            ServiceDate = f.ServiceDate,
            OperatorUserId = f.OperatorUserId,
            OperatorName = map.TryGetValue(f.OperatorUserId, out var name) ? name : null,
            ServedCount = f.ServedCount,
            AvgServeToCompleteSec = f.AvgServeToCompleteSec,
            AvgTotalLeadTimeSec = f.AvgTotalLeadTimeSec,
            WindowMin = f.WindowMin,
            WindowMax = f.WindowMax
        }));
    }

    // ==== Auxiliar: join con Users ===========================================

    private async Task HydrateOperatorNames(StatsResponseDto dto)
    {
        var ids = dto.ByOperator.Select(x => x.OperatorUserId).Distinct().ToList();
        if (ids.Count == 0) return;

        var map = await _db.Users
            .Where(u => ids.Contains(u.Id))
            .Select(u => new { u.Id, u.Name, u.Email })
            .ToDictionaryAsync(x => x.Id, x => x.Name ?? x.Email ?? x.Id.ToString());

        foreach (var op in dto.ByOperator)
        {
            if (map.TryGetValue(op.OperatorUserId, out var name))
                op.OperatorName = name;
        }
    }
}
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Siestur.Data;
using Siestur.DTOs.Turns;
using Siestur.Models;
using Siestur.Services.Hubs;

namespace Siestur.Controllers;

[ApiController]
[Route("turns")]
[Authorize] // Colaborador y Admin pueden crear/consultar
public class TurnsController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly IHubContext<TurnsHub> _turnsHub;

    public TurnsController(ApplicationDbContext db, IHubContext<TurnsHub> turnsHub)
    {
        _db = db;
        _turnsHub = turnsHub;
    }

    /// <summary>
    /// Crea el siguiente turno PENDING, incrementando el contador del día.
    /// Opcionalmente permite fijar un número de inicio si StartOverride es mayor al contador actual.
    /// </summary>
    [HttpPost]
    public async Task<ActionResult<TurnResponseDto>> Create([FromBody] CreateTurnRequestDto dto)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        await using var tx = await _db.Database.BeginTransactionAsync();

        var dc = await _db.DayCounters.FirstOrDefaultAsync(x => x.ServiceDate == today);
        if (dc is null)
        {
            var settings = await _db.Settings.AsNoTracking().FirstOrDefaultAsync();
            var startDefault = settings?.StartNumberDefault
                ?? int.Parse(Environment.GetEnvironmentVariable("Siestur__StartNumberDefault") ?? "0");
            dc = new DayCounter { ServiceDate = today, NextNumber = startDefault };
            _db.DayCounters.Add(dc);
            await _db.SaveChangesAsync();
        }

        if (dto?.StartOverride is int start && start > dc.NextNumber)
        {
            dc.NextNumber = start;
            await _db.SaveChangesAsync();
        }

        var number = dc.NextNumber;
        dc.NextNumber = number + 1;
        await _db.SaveChangesAsync();

        // Validar Kind
        var kind = string.IsNullOrWhiteSpace(dto?.Kind) ? "NORMAL" : dto.Kind.ToUpperInvariant();
        if (kind != "NORMAL" && kind != "DISABILITY" && kind != "SPECIAL")
            return BadRequest("Tipo de turno inválido. Use NORMAL, DISABILITY o SPECIAL.");

        var turn = new Turn
        {
            Number = number,
            Status = "PENDING",
            CreatedAt = DateTime.UtcNow,
            Kind = kind
        };

        _db.Turns.Add(turn);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        var dtoResp = await MapToDto(turn);

        await _turnsHub.Clients.All.SendAsync("turns:created", dtoResp);

        return CreatedAtAction(nameof(GetRecent), new { limit = 1 }, dtoResp);
    }

    /// <summary>
    /// Devuelve los últimos N turnos asignados (por defecto 10).
    /// </summary>
    [HttpGet("recent")]
    public async Task<ActionResult<RecentTurnsResponseDto>> GetRecent([FromQuery] int limit = 10)
    {
        limit = Math.Clamp(limit, 1, 50);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var items = await _db.Turns
            .AsNoTracking()
            .Where(t => DateOnly.FromDateTime(t.CreatedAt) == today)
            .OrderByDescending(t => t.Number) // últimos asignados primero
            .Take(limit)
            .Select(t => new TurnResponseDto
            {
                Id = t.Id,
                Number = t.Number,
                Status = t.Status,
                WindowNumber = t.Window != null ? t.Window.Number : (int?)null,
                CreatedAt = t.CreatedAt,
                CalledAt = t.CalledAt,
                ServedAt = t.ServedAt,
                SkippedAt = t.SkippedAt,
                CompletedAt = t.CompletedAt,   // NUEVO
                Kind = t.Kind                  // NUEVO
            })
            .ToListAsync();

        return Ok(new RecentTurnsResponseDto { Items = items });
    }

    /// <summary>
    /// (Opcional) Lista simple de pendientes en FIFO (para debug o para vista del asignador).
    /// </summary>
    [HttpGet("pending")]
    public async Task<ActionResult<IEnumerable<TurnResponseDto>>> GetPending()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var items = await _db.Turns
            .AsNoTracking()
            .Where(t => t.Status == "PENDING" && DateOnly.FromDateTime(t.CreatedAt) == today)
            .OrderBy(t => t.Number) // FIFO por número ascendente
            .ThenBy(t => t.CreatedAt)
            .Select(t => new TurnResponseDto
            {
                Id = t.Id,
                Number = t.Number,
                Status = t.Status,
                WindowNumber = t.Window != null ? t.Window.Number : (int?)null,
                CreatedAt = t.CreatedAt,
                CalledAt = t.CalledAt,
                ServedAt = t.ServedAt,
                SkippedAt = t.SkippedAt,
                CompletedAt = t.CompletedAt,   // NUEVO
                Kind = t.Kind                  // NUEVO
            })
            .ToListAsync();

        return Ok(items);
    }

    // ---- helpers ----
    private async Task<TurnResponseDto> MapToDto(Turn t)
    {
        int? windowNumber = null;
        if (t.WindowId.HasValue)
        {
            var w = await _db.Windows.AsNoTracking().FirstOrDefaultAsync(x => x.Id == t.WindowId.Value);
            windowNumber = w?.Number;
        }

        return new TurnResponseDto
        {
            Id = t.Id,
            Number = t.Number,
            Status = t.Status,
            WindowNumber = windowNumber,
            CreatedAt = t.CreatedAt,
            CalledAt = t.CalledAt,
            ServedAt = t.ServedAt,
            SkippedAt = t.SkippedAt,
            CompletedAt = t.CompletedAt, // NUEVO
            Kind = t.Kind                // NUEVO
        };
    }
}
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Siestur.Data;
using Siestur.DTOs.Windows;
using Siestur.Models;
using Siestur.Services.Hubs;

namespace Siestur.Controllers;

[ApiController]
[Route("windows")]
[Authorize] // Admin y Colaborador
public class WindowsController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly IHubContext<WindowsHub> _windowsHub;
    private readonly IHubContext<TurnsHub> _turnsHub;

    public WindowsController(
        ApplicationDbContext db,
        IHubContext<WindowsHub> windowsHub,
        IHubContext<TurnsHub> turnsHub)
    {
        _db = db;
        _windowsHub = windowsHub;
        _turnsHub = turnsHub;
    }

    // ====== INICIAR SESIÓN EN UNA VENTANILLA ======
    // Colaborador elige el número de ventanilla (creada por Admin) y abre su sesión de trabajo.
    // Requisito: el colaborador puede elegir qué número de ventanilla utilizará el día. :contentReference[oaicite:3]{index=3}
    [HttpPost("sessions")]
    public async Task<ActionResult> StartWindowSession([FromBody] StartWindowSessionDto dto)
    {
        if (dto.WindowNumber <= 0) return BadRequest("Número de ventanilla inválido.");

        var win = await _db.Windows.FirstOrDefaultAsync(w => w.Number == dto.WindowNumber && w.Active);
        if (win is null) return NotFound("La ventanilla no existe o está inactiva.");

        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdStr, out var userId)) return Unauthorized();

        // Cierra cualquier sesión previa abierta del usuario
        var openMine = await _db.WorkerSessions
            .Where(ws => ws.UserId == userId && ws.EndedAt == null)
            .ToListAsync();
        foreach (var s in openMine) s.EndedAt = DateTime.UtcNow;

        // (Regla simple) Permitimos sesiones concurrentes en la misma ventanilla si el otro ya cerró.
        // Si quieres bloqueo duro por ventanilla, valida que no existan otras sesiones abiertas con ese WindowId.

        var session = new WorkerSession
        {
            UserId = userId,
            Mode = "WINDOW",
            WindowId = win.Id,
            StartedAt = DateTime.UtcNow
        };
        _db.WorkerSessions.Add(session);
        await _db.SaveChangesAsync();

        await _windowsHub.Clients.All.SendAsync("windows:updated");
        return Ok(new { message = "Sesión de ventanilla iniciada.", windowNumber = win.Number });
    }

    // ====== TOMAR SIGUIENTE TURNO (FIFO) ======
    // Lógica: primer Turn con Status=PENDING ordenado por Number ASC, CreatedAt ASC. :contentReference[oaicite:4]{index=4}
    [HttpPost("{windowNumber:int}/next")]
    public async Task<ActionResult<WindowActionResponseDto>> TakeNext([FromRoute] int windowNumber)
    {
        var win = await _db.Windows.AsNoTracking().FirstOrDefaultAsync(w => w.Number == windowNumber && w.Active);
        if (win is null) return NotFound("Ventanilla no encontrada.");

        // DISABILITY primero, si no hay, NORMAL/SPECIAL
        var turn = await _db.Turns
            .Where(t => t.Status == "PENDING")
            .OrderBy(t => t.Kind == "DISABILITY" ? 0 : 1) // prioridad
            .ThenBy(t => t.Number).ThenBy(t => t.CreatedAt)
            .FirstOrDefaultAsync();

        if (turn is null) return NotFound("No hay turnos pendientes.");

        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        Guid.TryParse(userIdStr, out var userId);

        turn.Status = "CALLED";
        turn.CalledAt = DateTime.UtcNow;
        turn.CalledByUserId = userId;
        turn.WindowId = win.Id;

        await _db.SaveChangesAsync();

        var resp = new WindowActionResponseDto
        {
            TurnId = turn.Id,
            TurnNumber = turn.Number,
            Status = turn.Status,
            WindowNumber = windowNumber,
            CalledAt = turn.CalledAt,
            Kind = turn.Kind
        };

        // Reactividad
        await _turnsHub.Clients.All.SendAsync("turns:updated", resp);
        await _windowsHub.Clients.All.SendAsync("windows:updated");
        await _windowsHub.Clients.All.SendAsync("windows:bell", new { windowNumber, turnNumber = turn.Number });

        return Ok(resp);
    }


    // ====== MARCAR "ATENDIENDO" (SERVING) ======
    [HttpPost("{windowNumber:int}/serve/{turnId:guid}")]
    public async Task<ActionResult<WindowActionResponseDto>> Serve([FromRoute] int windowNumber, [FromRoute] Guid turnId)
    {
        var win = await _db.Windows.AsNoTracking().FirstOrDefaultAsync(w => w.Number == windowNumber && w.Active);
        if (win is null) return NotFound("Ventanilla no encontrada.");

        var turn = await _db.Turns.FirstOrDefaultAsync(t => t.Id == turnId);
        if (turn is null) return NotFound("Turno no encontrado.");
        if (turn.WindowId == null) return BadRequest("El turno no está asignado a una ventanilla.");
        if (turn.Status != "CALLED") return BadRequest("El turno debe estar en estado CALLED para servir.");

        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        Guid.TryParse(userIdStr, out var userId);

        turn.Status = "SERVING";
        turn.ServedAt = DateTime.UtcNow;
        turn.ServedByUserId = userId;
        await _db.SaveChangesAsync();

        var resp = new WindowActionResponseDto
        {
            TurnId = turn.Id,
            TurnNumber = turn.Number,
            Status = turn.Status,
            WindowNumber = windowNumber,
            CalledAt = turn.CalledAt,
            ServedAt = turn.ServedAt,
            Kind = turn.Kind
        };

        await _turnsHub.Clients.All.SendAsync("turns:updated", resp);
        await _windowsHub.Clients.All.SendAsync("windows:updated");

        return Ok(resp);
    }

    // ====== COMPLETAR ======
    [HttpPost("{windowNumber:int}/complete/{turnId:guid}")]
    public async Task<ActionResult<WindowActionResponseDto>> Complete([FromRoute] int windowNumber, [FromRoute] Guid turnId)
    {
        var win = await _db.Windows.AsNoTracking().FirstOrDefaultAsync(w => w.Number == windowNumber && w.Active);
        if (win is null) return NotFound("Ventanilla no encontrada.");

        var turn = await _db.Turns.FirstOrDefaultAsync(t => t.Id == turnId);
        if (turn is null) return NotFound("Turno no encontrado.");
        if (turn.Status != "SERVING" && turn.Status != "CALLED")
            return BadRequest("Solo se puede completar un turno en CALLED o SERVING.");

        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        Guid.TryParse(userIdStr, out var userId);

        turn.Status = "DONE";
        turn.CompletedAt = DateTime.UtcNow;
        turn.CompletedByUserId = userId;
        await _db.SaveChangesAsync();

        var resp = new WindowActionResponseDto
        {
            TurnId = turn.Id,
            TurnNumber = turn.Number,
            Status = turn.Status,
            WindowNumber = windowNumber,
            CalledAt = turn.CalledAt,
            ServedAt = turn.ServedAt,
            CompletedAt = turn.CompletedAt,
            Kind = turn.Kind
        };

        await _turnsHub.Clients.All.SendAsync("turns:updated", resp);
        await _windowsHub.Clients.All.SendAsync("windows:updated");

        return Ok(resp);
    }

    // ====== OMITIR (SKIP) ======
    [HttpPost("{windowNumber:int}/skip/{turnId:guid}")]
    public async Task<ActionResult<WindowActionResponseDto>> Skip([FromRoute] int windowNumber, [FromRoute] Guid turnId)
    {
        var win = await _db.Windows.AsNoTracking().FirstOrDefaultAsync(w => w.Number == windowNumber && w.Active);
        if (win is null) return NotFound("Ventanilla no encontrada.");

        var turn = await _db.Turns.FirstOrDefaultAsync(t => t.Id == turnId);
        if (turn is null) return NotFound("Turno no encontrado.");
        if (turn.Status != "CALLED")
            return BadRequest("Solo se puede omitir un turno en estado CALLED.");

        turn.Status = "SKIPPED";
        turn.SkippedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var resp = new WindowActionResponseDto
        {
            TurnId = turn.Id,
            TurnNumber = turn.Number,
            Status = turn.Status,
            WindowNumber = windowNumber,
            CalledAt = turn.CalledAt,
            ServedAt = turn.ServedAt,
            SkippedAt = turn.SkippedAt
        };

        await _turnsHub.Clients.All.SendAsync("turns:updated", resp);
        await _windowsHub.Clients.All.SendAsync("windows:updated");

        return Ok(resp);
    }
    [HttpPost("{windowNumber:int}/bell")]
    public async Task<ActionResult> RingBell([FromRoute] int windowNumber)
    {
        var win = await _db.Windows.AsNoTracking().FirstOrDefaultAsync(w => w.Number == windowNumber && w.Active);
        if (win is null) return NotFound("Ventanilla no encontrada.");

        await _windowsHub.Clients.All.SendAsync("windows:bell", new { windowNumber });

        return Ok(new { message = "Campana enviada." });
    }


    // ====== OVERVIEW (para TV/paneles) ======
    // Muestra ventanillas y su turno actual + próximos N turnos pendientes. Vista pública la servirá otro controller con key, pero esto entrega la data.
    // Requisito: la pantalla principal debe mostrar ventanillas, turno atendiendo y próximos. :contentReference[oaicite:5]{index=5}
    [HttpGet("overview")]
    [AllowAnonymous]
    public async Task<ActionResult<OverviewResponseDto>> Overview([FromQuery] int upcoming = 10)
    {
        upcoming = Math.Clamp(upcoming, 1, 50);

        // Ventanillas activas
        var windows = await _db.Windows.AsNoTracking()
            .Where(w => w.Active)
            .OrderBy(w => w.Number)
            .ToListAsync();

        // Turno actual (CALLED/SERVING) por ventanilla
        var nowByWin = await _db.Turns.AsNoTracking()
            .Where(t => t.WindowId != null && (t.Status == "CALLED" || t.Status == "SERVING"))
            .GroupBy(t => t.WindowId)
            .Select(g => g.OrderByDescending(x => x.CalledAt).First())
            .ToListAsync();

        var mapWinIdToTurn = nowByWin.ToDictionary(x => x.WindowId!.Value, x => x);

        var winDtos = windows.Select(w =>
        {
            if (mapWinIdToTurn.TryGetValue(w.Id, out var t))
            {
                return new WindowNowDto
                {
                    WindowNumber = w.Number,
                    CurrentTurn = t.Number,
                    Status = t.Status,
                    Kind = t.Kind
                };
            }
            return new WindowNowDto { WindowNumber = w.Number };
        }).ToList();

        // Próximos ♿
        var upDis = await _db.Turns.AsNoTracking()
            .Where(t => t.Status == "PENDING" && t.Kind == "DISABILITY")
            .OrderBy(t => t.Number).ThenBy(t => t.CreatedAt)
            .Take(upcoming)
            .Select(t => t.Number)
            .ToListAsync();

        // Próximos normales/especiales
        var upNorm = await _db.Turns.AsNoTracking()
            .Where(t => t.Status == "PENDING" && t.Kind != "DISABILITY")
            .OrderBy(t => t.Number).ThenBy(t => t.CreatedAt)
            .Take(upcoming)
            .Select(t => t.Number)
            .ToListAsync();

        // Compatibilidad
        var flatCompat = upDis.Concat(upNorm).Take(upcoming).ToList();

        return Ok(new OverviewResponseDto
        {
            Windows = winDtos,
            Upcoming = flatCompat,
            UpcomingDisability = upDis,
            UpcomingNormal = upNorm
        });
    }
}