package com.imsolver.metabridgeandroid.data

import androidx.room.Entity
import androidx.room.PrimaryKey
import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import androidx.room.Database
import androidx.room.RoomDatabase

@Entity(tableName = "neural_memories")
data class NeuralMemory(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val timestamp: Long,
    val audioPath: String,
    val transcript: String? = null,
    val summary: String? = null,
    val associatedImagePath: String? = null
)

@Dao
interface NeuralMemoryDao {
    @Insert
    suspend fun insert(memory: NeuralMemory)

    @Query("SELECT * FROM neural_memories ORDER BY timestamp DESC")
    suspend fun getAll(): List<NeuralMemory>

    @Query("DELETE FROM neural_memories WHERE id = :id")
    suspend fun delete(id: Int)
}

@Database(entities = [NeuralMemory::class], version = 1)
abstract class MemoryDatabase : RoomDatabase() {
    abstract fun memoryDao(): NeuralMemoryDao
}
