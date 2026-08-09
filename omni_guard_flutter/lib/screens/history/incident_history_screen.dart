import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../config/theme.dart';
import '../../models/incident_model.dart';
import '../../services/api_service.dart';

class IncidentHistoryScreen extends StatefulWidget {
  const IncidentHistoryScreen({super.key});

  @override
  State<IncidentHistoryScreen> createState() => _IncidentHistoryScreenState();
}

class _IncidentHistoryScreenState extends State<IncidentHistoryScreen> {
  List<IncidentModel> _incidents = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  Future<void> _loadHistory() async {
    setState(() => _isLoading = true);
    final list = await ApiService.fetchIncidentHistory();
    if (list.isEmpty) {
      // Mock demo data for display
      _incidents = [
        IncidentModel(
          id: 'inc_01',
          timestamp: DateTime.now().subtract(const Duration(days: 1, hours: 3)).toIso8601String(),
          triggerMethod: 'Shake Gesture (Accelerometer)',
          status: 'resolved',
          latitude: 37.7749,
          longitude: -122.4194,
          address: 'Market St, San Francisco, CA',
          durationSeconds: 142,
        ),
        IncidentModel(
          id: 'inc_02',
          timestamp: DateTime.now().subtract(const Duration(days: 4, hours: 8)).toIso8601String(),
          triggerMethod: 'Manual SOS Button',
          status: 'cancelled',
          latitude: 37.7833,
          longitude: -122.4167,
          address: 'Mission St, San Francisco, CA',
          durationSeconds: 18,
        ),
      ];
    } else {
      _incidents = list;
    }
    setState(() => _isLoading = false);
  }

  String _formatDate(String isoString) {
    try {
      final date = DateTime.parse(isoString);
      return DateFormat('MMM dd, yyyy • hh:mm a').format(date);
    } catch (_) {
      return isoString;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.backgroundDark,
      appBar: AppBar(
        title: const Text('INCIDENT HISTORY'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: _loadHistory,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryCrimson))
          : _incidents.isEmpty
              ? const Center(
                  child: Text(
                    'No emergency incidents logged yet.',
                    style: TextStyle(color: AppTheme.textSecondary),
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(20),
                  itemCount: _incidents.length,
                  itemBuilder: (context, index) {
                    final item = _incidents[index];
                    final isResolved = item.status.toLowerCase() == 'resolved';

                    return Container(
                      margin: const EdgeInsets.only(bottom: 14),
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: AppTheme.cardDark,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: AppTheme.borderDark, width: 1),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Row(
                                children: [
                                  Icon(
                                    Icons.warning_amber_rounded,
                                    color: isResolved ? AppTheme.successGreen : AppTheme.accentAmber,
                                    size: 18,
                                  ),
                                  const SizedBox(width: 8),
                                  Text(
                                    item.triggerMethod,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 14,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ],
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                decoration: BoxDecoration(
                                  color: isResolved
                                      ? AppTheme.successGreen.withOpacity(0.15)
                                      : AppTheme.accentAmber.withOpacity(0.15),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  item.status.toUpperCase(),
                                  style: TextStyle(
                                    color: isResolved ? AppTheme.successGreen : AppTheme.accentAmber,
                                    fontSize: 10,
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Row(
                            children: [
                              const Icon(Icons.access_time_rounded, size: 14, color: AppTheme.textMuted),
                              const SizedBox(width: 6),
                              Text(
                                _formatDate(item.timestamp),
                                style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12),
                              ),
                            ],
                          ),
                          if (item.address != null) ...[
                            const SizedBox(height: 6),
                            Row(
                              children: [
                                const Icon(Icons.location_on_outlined, size: 14, color: AppTheme.textMuted),
                                const SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    item.address!,
                                    style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ],
                      ),
                    );
                  },
                ),
    );
  }
}
